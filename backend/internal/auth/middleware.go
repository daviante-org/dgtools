package auth

import (
	"context"
	"net/http"
	"net/url"
	"strings"

	"github.com/daviante-org/dgtools/backend/internal/config"
	"github.com/daviante-org/dgtools/backend/internal/crypto"
	"github.com/daviante-org/dgtools/backend/internal/db"
)

type ctxKey int

const (
	ctxKeySession ctxKey = iota + 1
	ctxKeyUser
)

// SessionFromContext returns the authenticated session stored on the request context.
func SessionFromContext(ctx context.Context) (*db.Session, bool) {
	sess, ok := ctx.Value(ctxKeySession).(*db.Session)
	return sess, ok && sess != nil
}

// UserFromContext returns the authenticated user stored on the request context.
func UserFromContext(ctx context.Context) (*db.User, bool) {
	user, ok := ctx.Value(ctxKeyUser).(*db.User)
	return user, ok && user != nil
}

// WithAuthContext attaches session and user to a context (also useful in tests).
func WithAuthContext(ctx context.Context, sess *db.Session, user *db.User) context.Context {
	ctx = context.WithValue(ctx, ctxKeySession, sess)
	ctx = context.WithValue(ctx, ctxKeyUser, user)
	return ctx
}

// RequireSession validates the HttpOnly session cookie, refreshes OIDC offline_access tokens when needed,
// and verifies Origin + X-CSRF-Token on mutating HTTP methods.
func RequireSession(cfg *config.Config, store *db.Store, svc *Service) func(http.Handler) http.Handler {
	allowedOrigin := extractOrigin(cfg.AppBaseURL)

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(cfg.SessionCookieName())
			if err != nil || strings.TrimSpace(cookie.Value) == "" {
				writeJSONError(w, http.StatusUnauthorized, "authentication required")
				return
			}

			sess, user, err := store.GetSessionWithUserByTokenHash(r.Context(), crypto.SHA256Bytes(cookie.Value))
			if err != nil {
				writeJSONError(w, http.StatusUnauthorized, "invalid or expired session")
				return
			}

			if svc != nil {
				if err := svc.RefreshSessionIfNeeded(r.Context(), sess); err != nil {
					writeJSONError(w, http.StatusUnauthorized, "session refresh failed")
					return
				}
			}

			if isMutatingMethod(r.Method) {
				if !VerifyCSRF(r, sess.CSRFToken, allowedOrigin) {
					writeJSONError(w, http.StatusForbidden, "invalid CSRF token or origin")
					return
				}
			}

			_ = store.TouchSession(r.Context(), sess.ID)
			ctx := WithAuthContext(r.Context(), sess, user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// VerifyCSRF checks both X-CSRF-Token (constant-time) and Origin header (when present).
func VerifyCSRF(r *http.Request, expectedToken, allowedOrigin string) bool {
	if origin := strings.TrimSpace(r.Header.Get("Origin")); origin != "" && allowedOrigin != "" {
		if !crypto.ConstantTimeEqual(strings.ToLower(origin), strings.ToLower(allowedOrigin)) {
			return false
		}
	}
	provided := strings.TrimSpace(r.Header.Get("X-CSRF-Token"))
	if provided == "" || expectedToken == "" {
		return false
	}
	return crypto.ConstantTimeEqual(provided, expectedToken)
}

// LimitRequestBody caps incoming request bodies to prevent memory exhaustion.
func LimitRequestBody(maxBytes int64) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
			next.ServeHTTP(w, r)
		})
	}
}

func isMutatingMethod(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

func extractOrigin(rawURL string) string {
	u, err := url.Parse(rawURL)
	if err != nil || u.Scheme == "" || u.Host == "" {
		return ""
	}
	return u.Scheme + "://" + u.Host
}

func writeJSONError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_, _ = w.Write([]byte(`{"error":"` + msg + `"}`))
}
