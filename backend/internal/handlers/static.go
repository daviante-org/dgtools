package handlers

import (
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
)

const contentSecurityPolicy = "default-src 'self'; script-src 'self' 'report-sample'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"

// securityHeadersMiddleware applies strict browser security headers on all responses.
func securityHeadersMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Security-Policy", contentSecurityPolicy)
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), focus-without-user-activation=()")
		h.Set("Cross-Origin-Opener-Policy", "same-origin-allow-popups")
		h.Set("Cross-Origin-Resource-Policy", "same-origin")
		next.ServeHTTP(w, r)
	})
}

// spaFileServer serves static assets from staticDir with SPA fallback to index.html,
// while ensuring unknown /api/* paths return JSON 404 instead of HTML.
func spaFileServer(staticDir string) http.Handler {
	absRoot, err := filepath.Abs(staticDir)
	if err != nil {
		absRoot = staticDir
	}
	indexPath := filepath.Join(absRoot, "index.html")
	fileServer := http.FileServer(http.Dir(absRoot))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/api/") || r.URL.Path == "/api" {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
			return
		}

		clean := path.Clean("/" + r.URL.Path)
		rel := strings.TrimPrefix(clean, "/")
		candidate := filepath.Join(absRoot, filepath.FromSlash(rel))

		// Guard against path traversal outside absRoot
		if !strings.HasPrefix(candidate, absRoot) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}

		if info, statErr := os.Stat(candidate); statErr == nil && !info.IsDir() {
			switch {
			case clean == "/index.html" || clean == "/sw.js":
				w.Header().Set("Cache-Control", "no-cache")
			case strings.HasPrefix(clean, "/assets/"):
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			}
			fileServer.ServeHTTP(w, r)
			return
		}

		// Never serve index.html for missing versioned JS/CSS assets (stale chunks after deploy)
		if strings.HasPrefix(clean, "/assets/") {
			http.NotFound(w, r)
			return
		}

		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, indexPath)
	})
}
