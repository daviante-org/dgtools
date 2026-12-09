package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/go-chi/chi/v5"

	"github.com/daviante-org/dgtools/backend/internal/auth"
	"github.com/daviante-org/dgtools/backend/internal/config"
	"github.com/daviante-org/dgtools/backend/internal/db"
	"github.com/daviante-org/dgtools/backend/internal/history"
)

type API struct {
	mu              sync.RWMutex
	cfg             *config.Config
	store           *db.Store
	auth            *auth.Service
	setupToken      string
	cancelRetention context.CancelFunc
	appCtx          context.Context
	logger          *slog.Logger
}

func NewAPI(cfg *config.Config, store *db.Store, authSvc *auth.Service) *API {
	return &API{
		cfg:    cfg,
		store:  store,
		auth:   authSvc,
		appCtx: context.Background(),
		logger: slog.Default(),
	}
}

// ConfigureSetup wires the server context, logger, and one-time setup token (if setup is not yet locked).
func (a *API) ConfigureSetup(appCtx context.Context, logger *slog.Logger, setupToken string) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if appCtx != nil {
		a.appCtx = appCtx
	}
	if logger != nil {
		a.logger = logger
	}
	if !a.cfg.SetupCompleted {
		a.setupToken = setupToken
	}
}

// StartRetentionLoop launches the hourly MySQL retention cleanup loop for the active store.
func (a *API) StartRetentionLoop() {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.startRetentionLoopLocked()
}

func (a *API) startRetentionLoopLocked() {
	if a.cancelRetention != nil {
		a.cancelRetention()
		a.cancelRetention = nil
	}
	if a.cfg == nil || !a.cfg.SSOAndHistoryEnabled || a.store == nil {
		return
	}
	loopCtx, cancel := context.WithCancel(a.appCtx)
	a.cancelRetention = cancel
	store := a.store
	retentionDays := a.cfg.HistoryRetentionDays
	logger := a.logger

	go func() {
		ticker := time.NewTicker(time.Hour)
		defer ticker.Stop()
		for {
			select {
			case <-loopCtx.Done():
				return
			case <-ticker.C:
				pruneCtx, pruneCancel := context.WithTimeout(loopCtx, 30*time.Second)
				if err := store.PruneExpired(pruneCtx, retentionDays); err != nil && logger != nil {
					logger.Warn("retention cleanup error", "err", err)
				}
				pruneCancel()
			}
		}
	}()
}

// Close stops background loops and closes the active DB connection pool.
func (a *API) Close() {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.cancelRetention != nil {
		a.cancelRetention()
		a.cancelRetention = nil
	}
	if a.store != nil {
		_ = a.store.Close()
		a.store = nil
	}
}

func (a *API) snapshot() (*config.Config, *db.Store, *auth.Service) {
	a.mu.RLock()
	defer a.mu.RUnlock()
	return a.cfg, a.store, a.auth
}

func (a *API) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(securityHeadersMiddleware)
	r.Use(auth.LimitRequestBody(128 * 1024)) // 128 KB ceiling on API bodies

	r.Get("/api/health", a.handleHealth)
	r.Get("/api/config", a.handleConfig)

	// One-time setup endpoints (locked permanently once config.json is saved)
	r.Get("/api/setup/status", a.handleSetupStatus)
	r.Post("/api/setup/test-mysql", a.handleSetupTestMySQL)
	r.Post("/api/setup/test-oidc", a.handleSetupTestOIDC)
	r.Post("/api/setup/save", a.handleSetupSave)

	// SSO + MySQL routes (dynamically gated so hot-reload from /setup works without restart)
	r.Get("/api/auth/login", a.handleDynamicLogin)
	r.Get("/api/auth/callback", a.handleDynamicCallback)

	r.Group(func(pr chi.Router) {
		pr.Use(a.dynamicRequireSession)

		pr.Get("/api/auth/me", a.handleMe)
		pr.Post("/api/auth/logout", a.handleLogout)

		pr.Get("/api/sessions", a.handleListSessions)
		pr.Delete("/api/sessions/{id}", a.handleRevokeSession)

		pr.Get("/api/preferences", a.handleGetPreferences)
		pr.Put("/api/preferences", a.handlePutPreferences)

		pr.Get("/api/history", a.handleListHistory)
		pr.Get("/api/history/stats", a.handleHistoryStats)
		pr.Post("/api/history", a.handleCreateHistory)
		pr.Delete("/api/history/{id}", a.handleDeleteHistoryEntry)
		pr.Delete("/api/history", a.handleClearHistory)
	})

	a.mu.RLock()
	staticDir := a.cfg.StaticDir
	a.mu.RUnlock()
	if staticDir != "" {
		r.Handle("/*", spaFileServer(staticDir))
	}

	return r
}

func (a *API) handleDynamicLogin(w http.ResponseWriter, r *http.Request) {
	cfg, _, authSvc := a.snapshot()
	if !cfg.SSOAndHistoryEnabled || authSvc == nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "SSO is not enabled"})
		return
	}
	authSvc.HandleLogin(w, r)
}

func (a *API) handleDynamicCallback(w http.ResponseWriter, r *http.Request) {
	cfg, _, authSvc := a.snapshot()
	if !cfg.SSOAndHistoryEnabled || authSvc == nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "SSO is not enabled"})
		return
	}
	authSvc.HandleCallback(w, r)
}

func (a *API) dynamicRequireSession(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cfg, store, authSvc := a.snapshot()
		if !cfg.SSOAndHistoryEnabled || store == nil || authSvc == nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "SSO is not enabled"})
			return
		}
		auth.RequireSession(cfg, store, authSvc)(next).ServeHTTP(w, r)
	})
}

func (a *API) handleConfig(w http.ResponseWriter, _ *http.Request) {
	cfg, _, _ := a.snapshot()
	writeJSON(w, http.StatusOK, map[string]any{
		"ssoEnabled":     cfg.SSOAndHistoryEnabled,
		"historyEnabled": cfg.SSOAndHistoryEnabled,
		"setupCompleted": cfg.SetupCompleted,
		"mode":           cfg.Mode,
	})
}

func (a *API) handleHealth(w http.ResponseWriter, r *http.Request) {
	cfg, store, _ := a.snapshot()
	if !cfg.SSOAndHistoryEnabled || store == nil {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "mode": "open"})
		return
	}
	if err := store.Ping(r.Context()); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "degraded"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "mode": "sso"})
}

func (a *API) handleMe(w http.ResponseWriter, r *http.Request) {
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())
	writeJSON(w, http.StatusOK, map[string]any{
		"user":      user,
		"sessionId": sess.ID,
		"csrfToken": sess.CSRFToken,
	})
}

func (a *API) handleLogout(w http.ResponseWriter, r *http.Request) {
	cfg, store, authSvc := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())
	_ = store.RevokeSession(r.Context(), user.ID, sess.ID)

	http.SetCookie(w, &http.Cookie{
		Name:     cfg.SessionCookieName(),
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})

	writeJSON(w, http.StatusOK, map[string]string{
		"status":        "signed_out",
		"endSessionUrl": authSvc.EndSessionURL(),
	})
}

func (a *API) handleListSessions(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())
	items, err := store.ListActiveSessions(r.Context(), user.ID, sess.ID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list sessions"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"sessions": items})
}

func (a *API) handleRevokeSession(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	user, _ := auth.UserFromContext(r.Context())
	targetID := chi.URLParam(r, "id")
	if err := store.RevokeSession(r.Context(), user.ID, targetID); err != nil {
		if errors.Is(err, db.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "session not found"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to revoke session"})
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) handleGetPreferences(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	user, _ := auth.UserFromContext(r.Context())
	prefs, err := store.GetPreferences(r.Context(), user.ID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load preferences"})
		return
	}
	writeJSON(w, http.StatusOK, prefs)
}

func (a *API) handlePutPreferences(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	user, _ := auth.UserFromContext(r.Context())
	var body db.Preferences
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid preferences JSON"})
		return
	}
	if len(body.Favorites) > 200 {
		body.Favorites = body.Favorites[:200]
	}
	if len(body.RecentPaths) > 12 {
		body.RecentPaths = body.RecentPaths[:12]
	}
	if body.Theme != "dark" && body.Theme != "light" {
		body.Theme = "dark"
	}
	if body.Locale == "" || len(body.Locale) > 16 {
		body.Locale = "en"
	}
	if err := store.SavePreferences(r.Context(), user.ID, &body); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to save preferences"})
		return
	}
	writeJSON(w, http.StatusOK, &body)
}

func (a *API) handleListHistory(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())

	scope := r.URL.Query().Get("scope")
	sessionFilter := ""
	if scope == "" || scope == "session" {
		sessionFilter = sess.ID
	}

	toolPath := ""
	rawTool := r.URL.Query().Get("tool_path")
	if rawTool == "" {
		rawTool = r.URL.Query().Get("toolPath")
	}
	if rawTool != "" {
		if norm, err := history.NormalizeToolPath(rawTool); err == nil {
			toolPath = norm
		}
	}

	limit := clampInt(r.URL.Query().Get("limit"), 50, 1, 200)
	offset := clampInt(r.URL.Query().Get("offset"), 0, 0, 10000)

	items, err := store.ListHistory(r.Context(), user.ID, sessionFilter, toolPath, limit, offset)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load history"})
		return
	}

	type responseItem struct {
		ID           int64           `json:"id"`
		SessionID    string          `json:"sessionId"`
		ToolPath     string          `json:"toolPath"`
		Sensitivity  string          `json:"sensitivity"`
		Payload      json.RawMessage `json:"payload,omitempty"`
		PayloadBytes int             `json:"payloadBytes"`
		CreatedAt    time.Time       `json:"createdAt"`
	}
	resp := make([]responseItem, 0, len(items))
	for _, it := range items {
		ri := responseItem{
			ID:           it.ID,
			SessionID:    it.SessionID,
			ToolPath:     it.ToolPath,
			Sensitivity:  it.Sensitivity,
			PayloadBytes: it.PayloadBytes,
			CreatedAt:    it.CreatedAt,
		}
		if it.PayloadJSON != nil && it.Sensitivity == history.SensitivityFull {
			ri.Payload = json.RawMessage(*it.PayloadJSON)
		}
		resp = append(resp, ri)
	}

	writeJSON(w, http.StatusOK, map[string]any{"entries": resp})
}

func (a *API) handleCreateHistory(w http.ResponseWriter, r *http.Request) {
	cfg, store, _ := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())

	var body struct {
		ToolPath string          `json:"toolPath"`
		Payload  json.RawMessage `json:"payload"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	normPath, sensitivity, payloadPtr, payloadBytes, err := history.Evaluate(body.ToolPath, body.Payload, cfg.MaxHistoryPayload)
	if err != nil {
		status := http.StatusBadRequest
		if errors.Is(err, history.ErrPayloadTooLarge) {
			status = http.StatusRequestEntityTooLarge
		}
		writeJSON(w, status, map[string]string{"error": err.Error()})
		return
	}

	entry := &db.HistoryEntry{
		UserID:       user.ID,
		SessionID:    sess.ID,
		ToolPath:     normPath,
		Sensitivity:  sensitivity,
		PayloadJSON:  payloadPtr,
		PayloadBytes: payloadBytes,
		CreatedAt:    time.Now().UTC(),
	}
	id, err := store.InsertHistory(r.Context(), entry, cfg.HistoryMaxPerUser)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to store history"})
		return
	}
	entry.ID = id
	writeJSON(w, http.StatusCreated, map[string]any{
		"id":          id,
		"sessionId":   sess.ID,
		"toolPath":    normPath,
		"sensitivity": sensitivity,
		"createdAt":   entry.CreatedAt,
	})
}

func (a *API) handleDeleteHistoryEntry(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	user, _ := auth.UserFromContext(r.Context())
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid history id"})
		return
	}
	if err := store.DeleteHistoryEntry(r.Context(), user.ID, id); err != nil {
		if errors.Is(err, db.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "history entry not found"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to delete history entry"})
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) handleHistoryStats(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())

	days := clampInt(r.URL.Query().Get("days"), 14, 1, 90)
	stats, err := store.GetHistoryStats(r.Context(), user.ID, sess.ID, days)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load usage stats"})
		return
	}
	writeJSON(w, http.StatusOK, stats)
}

func (a *API) handleClearHistory(w http.ResponseWriter, r *http.Request) {
	_, store, _ := a.snapshot()
	sess, _ := auth.SessionFromContext(r.Context())
	user, _ := auth.UserFromContext(r.Context())

	scope := r.URL.Query().Get("scope")
	rawTool := r.URL.Query().Get("tool_path")
	if rawTool == "" {
		rawTool = r.URL.Query().Get("toolPath")
	}

	toolPath := ""
	if rawTool != "" {
		norm, err := history.NormalizeToolPath(rawTool)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid tool_path"})
			return
		}
		toolPath = norm
	}

	sessionFilter := ""
	if scope == "session" || (scope == "" && toolPath == "") {
		sessionFilter = sess.ID
	}

	deleted, err := store.ClearHistory(r.Context(), user.ID, sessionFilter, toolPath)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to clear history"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"deleted": deleted})
}

func clampInt(raw string, fallback, minVal, maxVal int) int {
	n, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	if n < minVal {
		return minVal
	}
	if n > maxVal {
		return maxVal
	}
	return n
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
