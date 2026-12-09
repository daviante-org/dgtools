package history

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestSensitiveToolStripsPayload(t *testing.T) {
	for path := range SensitiveToolPaths {
		gotPath, sens, payload, size, err := Evaluate(path, json.RawMessage(`{"secret":"top-secret"}`), 65536)
		if err != nil {
			t.Fatalf("Evaluate(%q) unexpected error: %v", path, err)
		}
		if gotPath != path {
			t.Fatalf("got path %q, want %q", gotPath, path)
		}
		if sens != SensitivityUsageOnly {
			t.Fatalf("path %q sensitivity = %q, want %q", path, sens, SensitivityUsageOnly)
		}
		if payload != nil || size != 0 {
			t.Fatalf("path %q must never retain payload: got %v (%d bytes)", path, payload, size)
		}
	}
}

func TestNonSensitiveToolStoresPayload(t *testing.T) {
	raw := json.RawMessage(`{"input":"name: dgtools"}`)
	gotPath, sens, payload, size, err := Evaluate("/yaml-to-json-converter", raw, 65536)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if gotPath != "/yaml-to-json-converter" || sens != SensitivityFull {
		t.Fatalf("unexpected result: path=%q sens=%q", gotPath, sens)
	}
	if payload == nil || *payload != string(raw) || size != len(raw) {
		t.Fatalf("payload mismatch: got %v (%d)", payload, size)
	}
}

func TestNonSensitiveToolRejectsOversizedPayload(t *testing.T) {
	huge := `{"input":"` + strings.Repeat("a", 2048) + `"}`
	_, _, _, _, err := Evaluate("/yaml-to-json-converter", json.RawMessage(huge), 1024)
	if err != ErrPayloadTooLarge {
		t.Fatalf("expected ErrPayloadTooLarge, got %v", err)
	}
}

func TestInvalidPathsRejected(t *testing.T) {
	for _, bad := range []string{"", "/", "/../etc/passwd", "/foo?bar=1", "/foo bar"} {
		if _, err := NormalizeToolPath(bad); err == nil {
			t.Fatalf("expected error for invalid path %q", bad)
		}
	}
}
