package handlers

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/daviante-org/dgtools/backend/internal/config"
)

func TestOpenModeSingleImageSPAAndSecurityHeaders(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("<!doctype html><div id='app'></div>"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "assets"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "assets", "app.js"), []byte("console.log('ok');"), 0o644); err != nil {
		t.Fatal(err)
	}

	api := NewAPI(&config.Config{
		SSOAndHistoryEnabled: false,
		StaticDir:            dir,
	}, nil, nil)
	router := api.Router()

	// 1. /api/config returns open mode JSON
	req := httptest.NewRequest(http.MethodGet, "/api/config", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"ssoEnabled":false`) {
		t.Fatalf("unexpected /api/config: %d %s", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("X-Frame-Options") != "DENY" || rec.Header().Get("Content-Security-Policy") == "" {
		t.Fatal("missing security headers on /api/config")
	}

	// 2. SPA route falls back to index.html with no-cache
	req = httptest.NewRequest(http.MethodGet, "/token-generator", nil)
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), "<div id='app'>") {
		t.Fatalf("expected SPA fallback index.html, got %d %s", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("Cache-Control") != "no-cache" {
		t.Fatalf("expected no-cache on SPA HTML, got %q", rec.Header().Get("Cache-Control"))
	}

	// 3. Static asset gets immutable cache header
	req = httptest.NewRequest(http.MethodGet, "/assets/app.js", nil)
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Header().Get("Cache-Control"), "immutable") {
		t.Fatalf("expected immutable cache on /assets/app.js, got %d %q", rec.Code, rec.Header().Get("Cache-Control"))
	}

	// 4. Unknown /api/* route returns 404 JSON, never index.html
	req = httptest.NewRequest(http.MethodGet, "/api/unknown", nil)
	rec = httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 on /api/unknown, got %d", rec.Code)
	}
}
