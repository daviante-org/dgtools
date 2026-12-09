package config

import (
	"os"
	"strings"
	"testing"
)

func TestLoadFromDirDefaultsToOpenModeUnlocked(t *testing.T) {
	dir := t.TempDir()
	cfg, err := LoadFromDir("8080", "/web", dir)
	if err != nil {
		t.Fatalf("expected open mode default, got error: %v", err)
	}
	if cfg.SSOAndHistoryEnabled {
		t.Fatal("expected SSOAndHistoryEnabled=false when config.json is absent")
	}
	if cfg.SetupCompleted {
		t.Fatal("expected SetupCompleted=false when config.json is absent")
	}
	if cfg.Mode != ModeOpen {
		t.Fatalf("expected mode=%q, got %q", ModeOpen, cfg.Mode)
	}
}

func TestSaveAndLoadOpenModeLocked(t *testing.T) {
	dir := t.TempDir()
	fc := &FileConfig{
		SetupCompleted: true,
		Mode:           ModeOpen,
	}
	if err := SaveFileConfig(dir, fc); err != nil {
		t.Fatalf("SaveFileConfig failed: %v", err)
	}

	cfg, err := LoadFromDir("8080", "", dir)
	if err != nil {
		t.Fatalf("LoadFromDir failed: %v", err)
	}
	if !cfg.SetupCompleted {
		t.Fatal("expected SetupCompleted=true")
	}
	if cfg.SSOAndHistoryEnabled {
		t.Fatal("expected SSOAndHistoryEnabled=false in open mode")
	}
}

func TestSaveAndLoadSSOMySQLMode(t *testing.T) {
	dir := t.TempDir()
	key, err := GenerateRandomHex(32)
	if err != nil {
		t.Fatalf("GenerateRandomHex failed: %v", err)
	}

	fc := &FileConfig{
		SetupCompleted:       true,
		Mode:                 ModeSSOMySQL,
		AppBaseURL:           "https://tools.example.com",
		MySQLHost:            "mysql",
		MySQLPort:            3306,
		MySQLUser:            "dgtools",
		MySQLPassword:        "p@ss/word:123?x",
		MySQLDatabase:        "dgtools",
		MySQLTLS:             "preferred",
		AutoMigrate:          true,
		OIDCIssuerURL:        "https://idp.example.com",
		OIDCClientID:         "dgtools-web",
		OIDCClientSecret:     "secret",
		TokenEncryptionKey:   key,
		CookieSecure:         true,
		SessionTTLHours:      168,
		HistoryMaxPerUser:    500,
		HistoryRetentionDays: 30,
	}
	if err := SaveFileConfig(dir, fc); err != nil {
		t.Fatalf("SaveFileConfig failed: %v", err)
	}

	// Verify env vars are NOT used to override config.json
	t.Setenv("OIDC_ISSUER_URL", "https://ignored.example.com")
	t.Setenv("MYSQL_DSN", "ignored")

	cfg, err := LoadFromDir("8080", "/web", dir)
	if err != nil {
		t.Fatalf("LoadFromDir failed: %v", err)
	}
	if !cfg.SetupCompleted || !cfg.SSOAndHistoryEnabled {
		t.Fatalf("expected SetupCompleted=true and SSOAndHistoryEnabled=true")
	}
	if cfg.OIDCIssuerURL != "https://idp.example.com" {
		t.Fatalf("expected issuer from config.json, got %q", cfg.OIDCIssuerURL)
	}
	if cfg.OIDCRedirectURL != "https://tools.example.com/api/auth/callback" {
		t.Fatalf("unexpected redirect URL: %q", cfg.OIDCRedirectURL)
	}
	if !strings.Contains(cfg.MySQLDSN, "tcp(mysql:3306)/dgtools") {
		t.Fatalf("unexpected DSN: %q", cfg.MySQLDSN)
	}
	if _, err := os.Stat(ConfigFilePath(dir)); err != nil {
		t.Fatalf("expected config.json to exist: %v", err)
	}
}

func TestLoadTLSConfiguration(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("DATA_DIR", dir)
	t.Setenv("PORT", "8443")

	t.Run("disabled when neither env var is set", func(t *testing.T) {
		t.Setenv("TLS_CERT_FILE", "")
		t.Setenv("TLS_KEY_FILE", "")
		cfg, err := Load()
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if cfg.TLSEnabled() {
			t.Fatal("expected TLSEnabled()=false")
		}
		if cfg.AppBaseURL != "http://localhost:8443" {
			t.Fatalf("expected http AppBaseURL, got %q", cfg.AppBaseURL)
		}
	})

	t.Run("errors when only one TLS env var is set", func(t *testing.T) {
		t.Setenv("TLS_CERT_FILE", "/certs/tls.crt")
		t.Setenv("TLS_KEY_FILE", "")
		if _, err := Load(); err == nil {
			t.Fatal("expected error when TLS_KEY_FILE is missing")
		}
	})

	t.Run("enabled when both TLS env vars are set", func(t *testing.T) {
		t.Setenv("TLS_CERT_FILE", "/certs/tls.crt")
		t.Setenv("TLS_KEY_FILE", "/certs/tls.key")
		cfg, err := Load()
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if !cfg.TLSEnabled() {
			t.Fatal("expected TLSEnabled()=true")
		}
		if cfg.AppBaseURL != "https://localhost:8443" {
			t.Fatalf("expected https AppBaseURL, got %q", cfg.AppBaseURL)
		}
	})
}
