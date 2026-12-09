package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/daviante-org/dgtools/backend/internal/config"
)

func TestSetupTokenVerificationAndPermanentLock(t *testing.T) {
	dir := t.TempDir()
	cfg, err := config.LoadFromDir("8080", "", dir)
	if err != nil {
		t.Fatalf("LoadFromDir failed: %v", err)
	}

	api := NewAPI(cfg, nil, nil)
	api.ConfigureSetup(context.Background(), nil, "test-secret-token-123")
	router := api.Router()

	// 1. Setup status is initially unlocked
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/setup/status", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var statusResp map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &statusResp)
	if statusResp["setupCompleted"] != false {
		t.Fatalf("expected setupCompleted=false, got %v", statusResp["setupCompleted"])
	}

	// 2. Wrong token is rejected with 403
	badBody, _ := json.Marshal(map[string]any{"setupToken": "wrong-token", "mode": "open"})
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/setup/save", bytes.NewReader(badBody)))
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for invalid token, got %d", rec.Code)
	}

	// 3. Valid token saves Open mode and permanently locks setup
	goodBody, _ := json.Marshal(map[string]any{"setupToken": "test-secret-token-123", "mode": "open"})
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/setup/save", bytes.NewReader(goodBody)))
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid save, got %d: %s", rec.Code, rec.Body.String())
	}

	// 4. Subsequent attempt with the same token is rejected (locked)
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/setup/save", bytes.NewReader(goodBody)))
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 once locked, got %d", rec.Code)
	}

	// 5. /api/config reflects setupCompleted=true and ssoEnabled=false
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/config", nil))
	var cfgResp map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &cfgResp)
	if cfgResp["setupCompleted"] != true || cfgResp["ssoEnabled"] != false {
		t.Fatalf("unexpected /api/config response: %v", cfgResp)
	}
}
