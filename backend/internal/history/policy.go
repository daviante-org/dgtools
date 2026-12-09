package history

import (
	"encoding/json"
	"errors"
	"strings"
)

const (
	SensitivityUsageOnly = "usage_only"
	SensitivityFull      = "full"
)

// SensitiveToolPaths is the server-authoritative denylist of tools whose user inputs
// must NEVER be persisted in MySQL. Only usage metadata (tool_path, session_id, timestamp) is recorded.
var SensitiveToolPaths = map[string]struct{}{
	"/encryption":                {},
	"/bcrypt":                    {},
	"/token-generator":           {},
	"/otp-code-generator":        {},
	"/bip39-generator":           {},
	"/hmac-generator":            {},
	"/rsa-key-pair-generator":    {},
	"/jwt-parser":                {},
	"/password-strength-analyser": {},
	"/basic-auth-generator":      {},
	"/pdf-signature-checker":     {},
	"/string-obfuscator":         {},
	"/uuid-generator":            {},
	"/ulid-generator":            {},
	"/safelink-decoder":          {},
	"/wifi-qr-code-generator":    {},
	"/hash-text":                 {},
}

var (
	ErrInvalidToolPath = errors.New("invalid tool path")
	ErrPayloadTooLarge = errors.New("history payload exceeds maximum allowed size")
	ErrInvalidPayload  = errors.New("history payload must be valid JSON")
)

// NormalizeToolPath canonicalizes and validates a tool route path (e.g. "/yaml-to-json-converter").
func NormalizeToolPath(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" || len(trimmed) > 128 {
		return "", ErrInvalidToolPath
	}
	if !strings.HasPrefix(trimmed, "/") {
		trimmed = "/" + trimmed
	}
	trimmed = strings.TrimRight(trimmed, "/")
	if trimmed == "" || strings.Contains(trimmed, "..") || strings.ContainsAny(trimmed, "?#\r\n ") {
		return "", ErrInvalidToolPath
	}
	return strings.ToLower(trimmed), nil
}

// IsSensitiveTool returns true if the tool path must never store user payload data.
func IsSensitiveTool(normalizedPath string) bool {
	_, ok := SensitiveToolPaths[normalizedPath]
	return ok
}

// Evaluate applies the tiered privacy policy to an incoming history record.
// For sensitive tools, any provided payload is stripped and sensitivity is forced to "usage_only".
func Evaluate(rawPath string, rawPayload json.RawMessage, maxPayloadBytes int) (path string, sensitivity string, payload *string, payloadBytes int, err error) {
	path, err = NormalizeToolPath(rawPath)
	if err != nil {
		return "", "", nil, 0, err
	}

	if IsSensitiveTool(path) {
		return path, SensitivityUsageOnly, nil, 0, nil
	}

	trimmed := strings.TrimSpace(string(rawPayload))
	if trimmed == "" || trimmed == "null" {
		return path, SensitivityUsageOnly, nil, 0, nil
	}

	if len(trimmed) > maxPayloadBytes {
		return "", "", nil, 0, ErrPayloadTooLarge
	}

	if !json.Valid([]byte(trimmed)) {
		return "", "", nil, 0, ErrInvalidPayload
	}

	return path, SensitivityFull, &trimmed, len(trimmed), nil
}
