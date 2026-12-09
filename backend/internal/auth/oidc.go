package auth

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"github.com/google/uuid"
	"golang.org/x/oauth2"

	"github.com/daviante-org/dgtools/backend/internal/config"
	"github.com/daviante-org/dgtools/backend/internal/crypto"
	"github.com/daviante-org/dgtools/backend/internal/db"
)

type oidcStateCookie struct {
	State        string    `json:"s"`
	Nonce        string    `json:"n"`
	CodeVerifier string    `json:"v"`
	RedirectTo   string    `json:"r"`
	ExpiresAt    time.Time `json:"e"`
}

// Service manages OIDC authentication, PKCE flows, and offline_access refresh tokens.
type Service struct {
	cfg            *config.Config
	store          *db.Store
	cipher         *crypto.Cipher
	provider       *oidc.Provider
	verifier       *oidc.IDTokenVerifier
	oauth2Config   *oauth2.Config
	endSessionURL  string
}

// NewService discovers the OIDC provider metadata and builds the auth service.
func NewService(ctx context.Context, cfg *config.Config, store *db.Store, cipher *crypto.Cipher) (*Service, error) {
	oidcCtx := NewOIDCContext(ctx)
	provider, err := oidc.NewProvider(oidcCtx, cfg.OIDCIssuerURL)
	if err != nil {
		return nil, fmt.Errorf("oidc discovery failed: %w", err)
	}

	var providerMeta struct {
		EndSessionEndpoint string `json:"end_session_endpoint"`
	}
	_ = provider.Claims(&providerMeta)

	oauthCfg := &oauth2.Config{
		ClientID:     cfg.OIDCClientID,
		ClientSecret: cfg.OIDCClientSecret,
		RedirectURL:  cfg.OIDCRedirectURL,
		Endpoint:     provider.Endpoint(),
		Scopes:       cfg.OIDCScopes,
	}

	verifier := provider.Verifier(&oidc.Config{
		ClientID: cfg.OIDCClientID,
	})

	return &Service{
		cfg:           cfg,
		store:         store,
		cipher:        cipher,
		provider:      provider,
		verifier:      verifier,
		oauth2Config:  oauthCfg,
		endSessionURL: providerMeta.EndSessionEndpoint,
	}, nil
}

// SafeRedirectPath ensures post-login redirects stay strictly relative to this app.
func SafeRedirectPath(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" || !strings.HasPrefix(trimmed, "/") || strings.HasPrefix(trimmed, "//") || strings.Contains(trimmed, "\\") {
		return "/"
	}
	u, err := url.Parse(trimmed)
	if err != nil || u.Scheme != "" || u.Host != "" {
		return "/"
	}
	return u.RequestURI()
}

// HandleLogin starts the OIDC Authorization Code + PKCE S256 flow.
func (s *Service) HandleLogin(w http.ResponseWriter, r *http.Request) {
	state, err := crypto.RandomToken(32)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}
	nonce, err := crypto.RandomToken(32)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}
	codeVerifier, err := crypto.RandomToken(48)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	payload, err := json.Marshal(oidcStateCookie{
		State:        state,
		Nonce:        nonce,
		CodeVerifier: codeVerifier,
		RedirectTo:   SafeRedirectPath(r.URL.Query().Get("redirect")),
		ExpiresAt:    time.Now().UTC().Add(5 * time.Minute),
	})
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	sealed, err := s.cipher.Encrypt(payload)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     s.cfg.OIDCStateCookieName(),
		Value:    base64.RawURLEncoding.EncodeToString(sealed),
		Path:     "/",
		MaxAge:   300,
		HttpOnly: true,
		Secure:   s.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})

	authURL := s.oauth2Config.AuthCodeURL(
		state,
		oidc.Nonce(nonce),
		oauth2.SetAuthURLParam("code_challenge", crypto.PKCEChallengeS256(codeVerifier)),
		oauth2.SetAuthURLParam("code_challenge_method", "S256"),
	)
	http.Redirect(w, r, authURL, http.StatusFound)
}

// HandleCallback validates the OIDC callback, verifies the ID token, encrypts the offline_access refresh token, and issues a session cookie.
func (s *Service) HandleCallback(w http.ResponseWriter, r *http.Request) {
	clearStateCookie := func() {
		http.SetCookie(w, &http.Cookie{
			Name:     s.cfg.OIDCStateCookieName(),
			Value:    "",
			Path:     "/",
			MaxAge:   -1,
			HttpOnly: true,
			Secure:   s.cfg.CookieSecure,
			SameSite: http.SameSiteLaxMode,
		})
	}
	defer clearStateCookie()

	if errParam := r.URL.Query().Get("error"); errParam != "" {
		s.redirectLoginError(w, r, "sso_denied")
		return
	}

	cookie, err := r.Cookie(s.cfg.OIDCStateCookieName())
	if err != nil {
		s.redirectLoginError(w, r, "missing_state")
		return
	}
	sealed, err := base64.RawURLEncoding.DecodeString(cookie.Value)
	if err != nil {
		s.redirectLoginError(w, r, "invalid_state")
		return
	}
	plain, err := s.cipher.Decrypt(sealed)
	if err != nil {
		s.redirectLoginError(w, r, "invalid_state")
		return
	}

	var st oidcStateCookie
	if err := json.Unmarshal(plain, &st); err != nil || time.Now().UTC().After(st.ExpiresAt) {
		s.redirectLoginError(w, r, "expired_state")
		return
	}

	if !crypto.ConstantTimeEqual(r.URL.Query().Get("state"), st.State) {
		s.redirectLoginError(w, r, "state_mismatch")
		return
	}

	code := r.URL.Query().Get("code")
	if code == "" {
		s.redirectLoginError(w, r, "missing_code")
		return
	}

	oidcCtx := NewOIDCContext(r.Context())
	oauthToken, err := s.oauth2Config.Exchange(
		oidcCtx,
		code,
		oauth2.SetAuthURLParam("code_verifier", st.CodeVerifier),
	)
	if err != nil {
		s.redirectLoginError(w, r, "exchange_failed")
		return
	}

	rawIDToken, ok := oauthToken.Extra("id_token").(string)
	if !ok || rawIDToken == "" {
		s.redirectLoginError(w, r, "missing_id_token")
		return
	}

	idToken, err := s.verifier.Verify(oidcCtx, rawIDToken)
	if err != nil {
		s.redirectLoginError(w, r, "invalid_id_token")
		return
	}
	if !crypto.ConstantTimeEqual(idToken.Nonce, st.Nonce) {
		s.redirectLoginError(w, r, "nonce_mismatch")
		return
	}

	var claims struct {
		Subject string `json:"sub"`
		Email   string `json:"email"`
		Name    string `json:"name"`
		Picture string `json:"picture"`
	}
	if err := idToken.Claims(&claims); err != nil || claims.Subject == "" {
		s.redirectLoginError(w, r, "invalid_claims")
		return
	}
	if claims.Name == "" {
		claims.Name = claims.Email
	}

	user, err := s.store.UpsertUser(r.Context(), idToken.Issuer, claims.Subject, claims.Email, claims.Name, claims.Picture)
	if err != nil {
		s.redirectLoginError(w, r, "user_store_error")
		return
	}

	var refreshEnc []byte
	if oauthToken.RefreshToken != "" {
		refreshEnc, err = s.cipher.Encrypt([]byte(oauthToken.RefreshToken))
		if err != nil {
			s.redirectLoginError(w, r, "encrypt_error")
			return
		}
	}

	rawSessionToken, err := crypto.RandomToken(32)
	if err != nil {
		s.redirectLoginError(w, r, "session_error")
		return
	}
	csrfToken, err := crypto.RandomToken(24)
	if err != nil {
		s.redirectLoginError(w, r, "session_error")
		return
	}

	now := time.Now().UTC()
	var tokenExp *time.Time
	if !oauthToken.Expiry.IsZero() {
		exp := oauthToken.Expiry.UTC()
		tokenExp = &exp
	}
	ua := r.UserAgent()
	if len(ua) > 512 {
		ua = ua[:512]
	}

	sess := &db.Session{
		ID:              uuid.NewString(),
		UserID:          user.ID,
		TokenHash:       crypto.SHA256Bytes(rawSessionToken),
		CSRFToken:       csrfToken,
		RefreshTokenEnc: refreshEnc,
		TokenExpiresAt:  tokenExp,
		ExpiresAt:       now.Add(s.cfg.SessionTTL),
		UserAgent:       ua,
		CreatedAt:       now,
		LastSeenAt:      now,
	}
	if err := s.store.CreateSession(r.Context(), sess); err != nil {
		s.redirectLoginError(w, r, "session_store_error")
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     s.cfg.SessionCookieName(),
		Value:    rawSessionToken,
		Path:     "/",
		MaxAge:   int(s.cfg.SessionTTL.Seconds()),
		HttpOnly: true,
		Secure:   s.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})

	http.Redirect(w, r, s.cfg.AppBaseURL+SafeRedirectPath(st.RedirectTo), http.StatusFound)
}

// RefreshSessionIfNeeded silently refreshes the OIDC token using the encrypted offline_access refresh token.
func (s *Service) RefreshSessionIfNeeded(ctx context.Context, sess *db.Session) error {
	if sess.TokenExpiresAt == nil || len(sess.RefreshTokenEnc) == 0 {
		return nil
	}
	if time.Now().UTC().Before(sess.TokenExpiresAt.Add(-2 * time.Minute)) {
		return nil
	}

	refreshPlain, err := s.cipher.Decrypt(sess.RefreshTokenEnc)
	if err != nil {
		return errors.New("failed to decrypt refresh token")
	}

	ts := s.oauth2Config.TokenSource(NewOIDCContext(ctx), &oauth2.Token{
		RefreshToken: string(refreshPlain),
		Expiry:       time.Now().Add(-time.Minute),
	})
	newTok, err := ts.Token()
	if err != nil {
		_ = s.store.RevokeSession(ctx, sess.UserID, sess.ID)
		return fmt.Errorf("oidc refresh failed: %w", err)
	}

	nextRefresh := sess.RefreshTokenEnc
	if newTok.RefreshToken != "" {
		enc, err := s.cipher.Encrypt([]byte(newTok.RefreshToken))
		if err == nil {
			nextRefresh = enc
		}
	}
	var nextExp *time.Time
	if !newTok.Expiry.IsZero() {
		t := newTok.Expiry.UTC()
		nextExp = &t
	}
	return s.store.UpdateSessionRefresh(ctx, sess.ID, nextRefresh, nextExp)
}

func (s *Service) EndSessionURL() string {
	return s.endSessionURL
}

func (s *Service) redirectLoginError(w http.ResponseWriter, r *http.Request, code string) {
	http.Redirect(w, r, s.cfg.AppBaseURL+"/login?error="+url.QueryEscape(code), http.StatusFound)
}
