package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"

	"github.com/daviante-org/dgtools/backend/internal/auth"
	"github.com/daviante-org/dgtools/backend/internal/config"
	"github.com/daviante-org/dgtools/backend/internal/crypto"
	"github.com/daviante-org/dgtools/backend/internal/db"
)

type setupTestMySQLRequest struct {
	SetupToken    string `json:"setupToken"`
	MySQLHost     string `json:"mysqlHost"`
	MySQLPort     int    `json:"mysqlPort"`
	MySQLUser     string `json:"mysqlUser"`
	MySQLPassword string `json:"mysqlPassword"`
	MySQLDatabase string `json:"mysqlDatabase"`
	MySQLTLS      string `json:"mysqlTls"`
}

type setupTestOIDCRequest struct {
	SetupToken    string `json:"setupToken"`
	OIDCIssuerURL string `json:"oidcIssuerUrl"`
}

type setupSaveRequest struct {
	SetupToken           string   `json:"setupToken"`
	Mode                 string   `json:"mode"`
	AppBaseURL           string   `json:"appBaseUrl"`
	MySQLHost            string   `json:"mysqlHost"`
	MySQLPort            int      `json:"mysqlPort"`
	MySQLUser            string   `json:"mysqlUser"`
	MySQLPassword        string   `json:"mysqlPassword"`
	MySQLDatabase        string   `json:"mysqlDatabase"`
	MySQLTLS             string   `json:"mysqlTls"`
	AutoMigrate          *bool    `json:"autoMigrate"`
	OIDCIssuerURL        string   `json:"oidcIssuerUrl"`
	OIDCClientID         string   `json:"oidcClientId"`
	OIDCClientSecret     string   `json:"oidcClientSecret"`
	OIDCRedirectURL      string   `json:"oidcRedirectUrl"`
	OIDCScopes           []string `json:"oidcScopes"`
	CookieSecure         *bool    `json:"cookieSecure"`
	SessionTTLHours      int      `json:"sessionTtlHours"`
	HistoryMaxPerUser    int      `json:"historyMaxPerUser"`
	HistoryRetentionDays int      `json:"historyRetentionDays"`
}

func (a *API) handleSetupStatus(w http.ResponseWriter, _ *http.Request) {
	cfg, _, _ := a.snapshot()
	writeJSON(w, http.StatusOK, map[string]any{
		"setupCompleted": cfg.SetupCompleted,
		"mode":           cfg.Mode,
		"dataDir":        cfg.DataDir,
	})
}

func (a *API) verifySetupUnlockedAndToken(providedToken string) (int, string) {
	a.mu.RLock()
	completed := a.cfg.SetupCompleted
	expected := a.setupToken
	a.mu.RUnlock()

	if completed {
		return http.StatusForbidden, "setup is already completed and locked"
	}
	if expected == "" || !crypto.ConstantTimeEqual(strings.TrimSpace(providedToken), expected) {
		time.Sleep(250 * time.Millisecond)
		return http.StatusForbidden, "invalid setup token"
	}
	return 0, ""
}

func (a *API) handleSetupTestMySQL(w http.ResponseWriter, r *http.Request) {
	var req setupTestMySQLRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "invalid request body"})
		return
	}
	if status, msg := a.verifySetupUnlockedAndToken(req.SetupToken); status != 0 {
		writeJSON(w, status, map[string]any{"ok": false, "error": msg})
		return
	}

	dsn, err := config.BuildMySQLDSN(req.MySQLHost, req.MySQLPort, req.MySQLUser, req.MySQLPassword, req.MySQLDatabase, req.MySQLTLS)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": err.Error()})
		return
	}

	store, err := db.Open(dsn)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "MySQL connection failed: " + err.Error()})
		return
	}
	defer store.Close()

	pingCtx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	if err := store.Ping(pingCtx); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "MySQL ping failed: " + err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "message": "MySQL connection succeeded"})
}

func (a *API) handleSetupTestOIDC(w http.ResponseWriter, r *http.Request) {
	var req setupTestOIDCRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "invalid request body"})
		return
	}
	if status, msg := a.verifySetupUnlockedAndToken(req.SetupToken); status != 0 {
		writeJSON(w, status, map[string]any{"ok": false, "error": msg})
		return
	}

	issuer := strings.TrimSpace(req.OIDCIssuerURL)
	if issuer == "" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "oidcIssuerUrl is required"})
		return
	}

	oidcCtx, cancel := context.WithTimeout(auth.NewOIDCContext(r.Context()), 10*time.Second)
	defer cancel()
	provider, err := oidc.NewProvider(oidcCtx, issuer)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "OIDC discovery failed: " + err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"ok":       true,
		"message":  "OIDC discovery succeeded",
		"authUrl":  provider.Endpoint().AuthURL,
		"tokenUrl": provider.Endpoint().TokenURL,
	})
}

func (a *API) handleSetupSave(w http.ResponseWriter, r *http.Request) {
	var req setupSaveRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "invalid request body"})
		return
	}

	a.mu.Lock()
	defer a.mu.Unlock()

	if a.cfg.SetupCompleted {
		writeJSON(w, http.StatusForbidden, map[string]any{"ok": false, "error": "setup is already completed and locked"})
		return
	}
	if a.setupToken == "" || !crypto.ConstantTimeEqual(strings.TrimSpace(req.SetupToken), a.setupToken) {
		time.Sleep(250 * time.Millisecond)
		writeJSON(w, http.StatusForbidden, map[string]any{"ok": false, "error": "invalid setup token"})
		return
	}

	mode := strings.TrimSpace(req.Mode)
	if mode != config.ModeOpen && mode != config.ModeSSOMySQL {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "mode must be 'open' or 'sso_mysql'"})
		return
	}

	port := a.cfg.Port
	staticDir := a.cfg.StaticDir
	dataDir := a.cfg.DataDir

	if mode == config.ModeOpen {
		fc := &config.FileConfig{
			SetupCompleted: true,
			Mode:           config.ModeOpen,
		}
		newCfg, err := config.FromFileConfig(fc, port, staticDir, dataDir)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		if err := config.SaveFileConfig(dataDir, fc); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"ok": false, "error": "failed to save config: " + err.Error()})
			return
		}
		a.cfg = newCfg
		a.setupToken = ""
		if a.logger != nil {
			a.logger.Info("setup completed and locked", "mode", config.ModeOpen)
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"ok":             true,
			"mode":           config.ModeOpen,
			"setupCompleted": true,
		})
		return
	}

	// Mode: sso_mysql
	autoMigrate := true
	if req.AutoMigrate != nil {
		autoMigrate = *req.AutoMigrate
	}
	cookieSecure := true
	if req.CookieSecure != nil {
		cookieSecure = *req.CookieSecure
	}

	encKey, err := config.GenerateRandomHex(32)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]any{"ok": false, "error": "failed to generate encryption key"})
		return
	}

	fc := &config.FileConfig{
		SetupCompleted:       true,
		Mode:                 config.ModeSSOMySQL,
		AppBaseURL:           strings.TrimSpace(req.AppBaseURL),
		MySQLHost:            strings.TrimSpace(req.MySQLHost),
		MySQLPort:            req.MySQLPort,
		MySQLUser:            strings.TrimSpace(req.MySQLUser),
		MySQLPassword:        req.MySQLPassword,
		MySQLDatabase:        strings.TrimSpace(req.MySQLDatabase),
		MySQLTLS:             strings.TrimSpace(req.MySQLTLS),
		AutoMigrate:          autoMigrate,
		OIDCIssuerURL:        strings.TrimSpace(req.OIDCIssuerURL),
		OIDCClientID:         strings.TrimSpace(req.OIDCClientID),
		OIDCClientSecret:     strings.TrimSpace(req.OIDCClientSecret),
		OIDCRedirectURL:      strings.TrimSpace(req.OIDCRedirectURL),
		OIDCScopes:           req.OIDCScopes,
		TokenEncryptionKey:   encKey,
		CookieSecure:         cookieSecure,
		SessionTTLHours:      req.SessionTTLHours,
		HistoryMaxPerUser:    req.HistoryMaxPerUser,
		HistoryRetentionDays: req.HistoryRetentionDays,
		MaxHistoryPayload:    65536,
	}

	newCfg, err := config.FromFileConfig(fc, port, staticDir, dataDir)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": err.Error()})
		return
	}

	cipher, err := crypto.NewCipher(newCfg.TokenEncryptionKey)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]any{"ok": false, "error": "failed to initialize encryption cipher"})
		return
	}

	newStore, err := db.Open(newCfg.MySQLDSN)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "MySQL connection failed: " + err.Error()})
		return
	}

	if newCfg.AutoMigrate {
		migCtx, cancelMig := context.WithTimeout(r.Context(), 30*time.Second)
		err = newStore.AutoMigrate(migCtx)
		cancelMig()
		if err != nil {
			_ = newStore.Close()
			writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "MySQL migration failed: " + err.Error()})
			return
		}
	}

	oidcCtx, cancelOIDC := context.WithTimeout(r.Context(), 15*time.Second)
	newAuth, err := auth.NewService(oidcCtx, newCfg, newStore, cipher)
	cancelOIDC()
	if err != nil {
		_ = newStore.Close()
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "OIDC initialization failed: " + err.Error()})
		return
	}

	if err := config.SaveFileConfig(dataDir, fc); err != nil {
		_ = newStore.Close()
		writeJSON(w, http.StatusInternalServerError, map[string]any{"ok": false, "error": "failed to save config: " + err.Error()})
		return
	}

	// Hot-swap runtime state and lock setup
	if a.store != nil {
		_ = a.store.Close()
	}
	a.cfg = newCfg
	a.store = newStore
	a.auth = newAuth
	a.setupToken = ""
	a.startRetentionLoopLocked()

	if a.logger != nil {
		a.logger.Info("setup completed and locked", "mode", config.ModeSSOMySQL)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"mode":           config.ModeSSOMySQL,
		"setupCompleted": true,
	})
}
