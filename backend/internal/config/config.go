package config

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"
)

const (
	ModeOpen     = "open"
	ModeSSOMySQL = "sso_mysql"
)

// FileConfig is the persistent setup configuration stored in <DATA_DIR>/config.json.
type FileConfig struct {
	SetupCompleted       bool     `json:"setupCompleted"`
	Mode                 string   `json:"mode"`
	AppBaseURL           string   `json:"appBaseUrl,omitempty"`
	MySQLHost            string   `json:"mysqlHost,omitempty"`
	MySQLPort            int      `json:"mysqlPort,omitempty"`
	MySQLUser            string   `json:"mysqlUser,omitempty"`
	MySQLPassword        string   `json:"mysqlPassword,omitempty"`
	MySQLDatabase        string   `json:"mysqlDatabase,omitempty"`
	MySQLTLS             string   `json:"mysqlTls,omitempty"`
	AutoMigrate          bool     `json:"autoMigrate"`
	OIDCIssuerURL        string   `json:"oidcIssuerUrl,omitempty"`
	OIDCClientID         string   `json:"oidcClientId,omitempty"`
	OIDCClientSecret     string   `json:"oidcClientSecret,omitempty"`
	OIDCRedirectURL      string   `json:"oidcRedirectUrl,omitempty"`
	OIDCScopes           []string `json:"oidcScopes,omitempty"`
	TokenEncryptionKey   string   `json:"tokenEncryptionKey,omitempty"`
	CookieSecure         bool     `json:"cookieSecure"`
	SessionTTLHours      int      `json:"sessionTtlHours,omitempty"`
	HistoryMaxPerUser    int      `json:"historyMaxPerUser,omitempty"`
	HistoryRetentionDays int      `json:"historyRetentionDays,omitempty"`
	MaxHistoryPayload    int      `json:"maxHistoryPayloadBytes,omitempty"`
}

// Config holds all active runtime settings for the DGTools Go server.
type Config struct {
	Port                 string
	StaticDir            string
	DataDir              string
	TLSCertFile          string
	TLSKeyFile           string
	SetupCompleted       bool
	Mode                 string
	AppBaseURL           string
	SSOAndHistoryEnabled bool
	MySQLDSN             string
	AutoMigrate          bool
	OIDCIssuerURL        string
	OIDCClientID         string
	OIDCClientSecret     string
	OIDCRedirectURL      string
	OIDCScopes           []string
	TokenEncryptionKey   []byte
	CookieSecure         bool
	SessionTTL           time.Duration
	HistoryMaxPerUser    int
	HistoryRetentionDays int
	MaxHistoryPayload    int
}

// TLSEnabled reports whether direct HTTPS termination is configured via TLS_CERT_FILE and TLS_KEY_FILE.
func (c *Config) TLSEnabled() bool {
	return c != nil && c.TLSCertFile != "" && c.TLSKeyFile != ""
}

// ConfigFilePath returns the path to config.json inside dataDir.
func ConfigFilePath(dataDir string) string {
	return filepath.Join(dataDir, "config.json")
}

// Load reads container bootstrap settings (PORT, STATIC_DIR, DATA_DIR, TLS_CERT_FILE, TLS_KEY_FILE)
// and loads application configuration strictly from <DATA_DIR>/config.json.
// When config.json does not exist yet, the server boots in Open mode with SetupCompleted=false.
func Load() (*Config, error) {
	port := getEnv("PORT", "8080")
	staticDir := strings.TrimSpace(os.Getenv("STATIC_DIR"))
	dataDir := getEnv("DATA_DIR", "./data")
	tlsCertFile := strings.TrimSpace(os.Getenv("TLS_CERT_FILE"))
	tlsKeyFile := strings.TrimSpace(os.Getenv("TLS_KEY_FILE"))
	if (tlsCertFile == "") != (tlsKeyFile == "") {
		return nil, errors.New("TLS_CERT_FILE and TLS_KEY_FILE must both be set to enable HTTPS")
	}

	cfg, err := LoadFromDir(port, staticDir, dataDir)
	if err != nil {
		return nil, err
	}
	cfg.TLSCertFile = tlsCertFile
	cfg.TLSKeyFile = tlsKeyFile
	if cfg.TLSEnabled() && !cfg.SetupCompleted && cfg.AppBaseURL == "http://localhost:"+port {
		cfg.AppBaseURL = "https://localhost:" + port
	}
	return cfg, nil
}

// LoadFromDir loads config.json from dataDir, or returns an unlocked Open-mode default if absent.
func LoadFromDir(port, staticDir, dataDir string) (*Config, error) {
	path := ConfigFilePath(dataDir)
	raw, err := os.ReadFile(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return &Config{
				Port:                 port,
				StaticDir:            staticDir,
				DataDir:              dataDir,
				SetupCompleted:       false,
				Mode:                 ModeOpen,
				SSOAndHistoryEnabled: false,
				AppBaseURL:           "http://localhost:" + port,
				AutoMigrate:          true,
				CookieSecure:         true,
				SessionTTL:           168 * time.Hour,
				HistoryMaxPerUser:    500,
				HistoryRetentionDays: 30,
				MaxHistoryPayload:    65536,
			}, nil
		}
		return nil, fmt.Errorf("read config file %s: %w", path, err)
	}

	var fc FileConfig
	if err := json.Unmarshal(raw, &fc); err != nil {
		return nil, fmt.Errorf("parse config file %s: %w", path, err)
	}
	return FromFileConfig(&fc, port, staticDir, dataDir)
}

// FromFileConfig validates a FileConfig and converts it into a runtime Config.
func FromFileConfig(fc *FileConfig, port, staticDir, dataDir string) (*Config, error) {
	if fc == nil {
		return nil, fmt.Errorf("config is nil")
	}

	mode := strings.TrimSpace(fc.Mode)
	if mode == "" {
		mode = ModeOpen
	}

	cfg := &Config{
		Port:                 port,
		StaticDir:            staticDir,
		DataDir:              dataDir,
		SetupCompleted:       fc.SetupCompleted,
		Mode:                 mode,
		AppBaseURL:           strings.TrimRight(strings.TrimSpace(fc.AppBaseURL), "/"),
		AutoMigrate:          fc.AutoMigrate,
		CookieSecure:         fc.CookieSecure,
		SessionTTL:           time.Duration(fc.SessionTTLHours) * time.Hour,
		HistoryMaxPerUser:    fc.HistoryMaxPerUser,
		HistoryRetentionDays: fc.HistoryRetentionDays,
		MaxHistoryPayload:    fc.MaxHistoryPayload,
	}

	if cfg.AppBaseURL == "" {
		cfg.AppBaseURL = "http://localhost:" + port
	}
	if cfg.SessionTTL < time.Hour {
		cfg.SessionTTL = 168 * time.Hour
	}
	if cfg.HistoryMaxPerUser < 10 {
		cfg.HistoryMaxPerUser = 500
	}
	if cfg.HistoryRetentionDays < 1 {
		cfg.HistoryRetentionDays = 30
	}
	if cfg.MaxHistoryPayload < 1024 || cfg.MaxHistoryPayload > 262144 {
		cfg.MaxHistoryPayload = 65536
	}

	switch mode {
	case ModeOpen:
		cfg.SSOAndHistoryEnabled = false
		return cfg, nil

	case ModeSSOMySQL:
		if _, err := validateBaseURL(cfg.AppBaseURL); err != nil {
			return nil, fmt.Errorf("invalid appBaseUrl: %w", err)
		}

		dsn, err := BuildMySQLDSN(fc.MySQLHost, fc.MySQLPort, fc.MySQLUser, fc.MySQLPassword, fc.MySQLDatabase, fc.MySQLTLS)
		if err != nil {
			return nil, err
		}
		cfg.MySQLDSN = dsn

		issuer := strings.TrimSpace(fc.OIDCIssuerURL)
		if _, err := validateBaseURL(issuer); err != nil {
			return nil, fmt.Errorf("invalid oidcIssuerUrl: %w", err)
		}
		cfg.OIDCIssuerURL = issuer

		clientID := strings.TrimSpace(fc.OIDCClientID)
		if clientID == "" {
			return nil, fmt.Errorf("oidcClientId is required in sso_mysql mode")
		}
		cfg.OIDCClientID = clientID
		cfg.OIDCClientSecret = strings.TrimSpace(fc.OIDCClientSecret)

		redirectURL := strings.TrimSpace(fc.OIDCRedirectURL)
		if redirectURL == "" {
			redirectURL = cfg.AppBaseURL + "/api/auth/callback"
		}
		if _, err := validateBaseURL(redirectURL); err != nil {
			return nil, fmt.Errorf("invalid oidcRedirectUrl: %w", err)
		}
		cfg.OIDCRedirectURL = redirectURL

		scopes := fc.OIDCScopes
		if len(scopes) == 0 {
			scopes = []string{"openid", "profile", "email", "offline_access"}
		}
		cfg.OIDCScopes = parseScopes(strings.Join(scopes, " "))

		keyRaw := strings.TrimSpace(fc.TokenEncryptionKey)
		if keyRaw == "" {
			return nil, fmt.Errorf("tokenEncryptionKey is required in sso_mysql mode")
		}
		key, err := decodeKey(keyRaw)
		if err != nil {
			return nil, fmt.Errorf("invalid tokenEncryptionKey: %w", err)
		}
		cfg.TokenEncryptionKey = key
		cfg.SSOAndHistoryEnabled = true
		return cfg, nil

	default:
		return nil, fmt.Errorf("unsupported mode %q (expected %q or %q)", mode, ModeOpen, ModeSSOMySQL)
	}
}

// SaveFileConfig writes config.json atomically with 0600 permissions inside dataDir.
func SaveFileConfig(dataDir string, fc *FileConfig) error {
	if err := os.MkdirAll(dataDir, 0o700); err != nil {
		return fmt.Errorf("create data directory %s: %w", dataDir, err)
	}
	payload, err := json.MarshalIndent(fc, "", "  ")
	if err != nil {
		return fmt.Errorf("marshal config: %w", err)
	}
	payload = append(payload, '\n')

	target := ConfigFilePath(dataDir)
	tmpFile := target + ".tmp"
	if err := os.WriteFile(tmpFile, payload, 0o600); err != nil {
		return fmt.Errorf("write temp config: %w", err)
	}
	if err := os.Rename(tmpFile, target); err != nil {
		_ = os.Remove(tmpFile)
		return fmt.Errorf("commit config file: %w", err)
	}
	return nil
}

// BuildMySQLDSN validates MySQL connection fields and returns a properly escaped go-sql-driver/mysql DSN.
func BuildMySQLDSN(host string, port int, user, password, database, tlsMode string) (string, error) {
	host = strings.TrimSpace(host)
	user = strings.TrimSpace(user)
	database = strings.TrimSpace(database)
	tlsMode = strings.TrimSpace(tlsMode)

	if host == "" {
		return "", fmt.Errorf("mysqlHost is required")
	}
	if port <= 0 || port > 65535 {
		port = 3306
	}
	if user == "" {
		return "", fmt.Errorf("mysqlUser is required")
	}
	if database == "" {
		return "", fmt.Errorf("mysqlDatabase is required")
	}

	mc := mysql.NewConfig()
	mc.User = user
	mc.Passwd = password
	mc.Net = "tcp"
	mc.Addr = net.JoinHostPort(host, strconv.Itoa(port))
	mc.DBName = database
	mc.ParseTime = true
	mc.Loc = time.UTC
	mc.Params = map[string]string{
		"charset": "utf8mb4",
	}

	switch strings.ToLower(tlsMode) {
	case "", "preferred":
		mc.TLSConfig = "preferred"
	case "true", "required":
		mc.TLSConfig = "true"
	case "skip-verify":
		mc.TLSConfig = "skip-verify"
	case "false", "disabled":
		mc.TLSConfig = "false"
	default:
		return "", fmt.Errorf("invalid mysqlTls value %q", tlsMode)
	}

	return mc.FormatDSN(), nil
}

// GenerateRandomHex returns a cryptographically random hex string of numBytes random bytes.
func GenerateRandomHex(numBytes int) (string, error) {
	buf := make([]byte, numBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func (c *Config) SessionCookieName() string {
	if c.CookieSecure {
		return "__Host-et_session"
	}
	return "et_session"
}

func (c *Config) OIDCStateCookieName() string {
	if c.CookieSecure {
		return "__Host-et_oidc"
	}
	return "et_oidc"
}

func validateBaseURL(raw string) (*url.URL, error) {
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return nil, fmt.Errorf("must be a valid http(s) URL")
	}
	return u, nil
}

func decodeKey(raw string) ([]byte, error) {
	if b, err := hex.DecodeString(raw); err == nil && len(b) == 32 {
		return b, nil
	}
	if b, err := base64.StdEncoding.DecodeString(raw); err == nil && len(b) == 32 {
		return b, nil
	}
	if b, err := base64.RawURLEncoding.DecodeString(raw); err == nil && len(b) == 32 {
		return b, nil
	}
	return nil, fmt.Errorf("must decode to exactly 32 bytes (AES-256)")
}

func parseScopes(raw string) []string {
	parts := strings.Fields(raw)
	seen := make(map[string]struct{}, len(parts))
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if _, ok := seen[p]; !ok {
			seen[p] = struct{}{}
			out = append(out, p)
		}
	}
	return out
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
