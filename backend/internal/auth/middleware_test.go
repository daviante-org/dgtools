package auth

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestSafeRedirectPath(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"", "/"},
		{"/encryption", "/encryption"},
		{"/yaml-to-json-converter?foo=1", "/yaml-to-json-converter?foo=1"},
		{"https://evil.example/phish", "/"},
		{"//evil.example/phish", "/"},
		{"/\\evil.example", "/"},
		{"javascript:alert(1)", "/"},
	}
	for _, tc := range cases {
		if got := SafeRedirectPath(tc.in); got != tc.want {
			t.Errorf("SafeRedirectPath(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestVerifyCSRF(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/api/history", nil)
	req.Header.Set("Origin", "https://tools.daviante.org")
	req.Header.Set("X-CSRF-Token", "secret-csrf")

	if !VerifyCSRF(req, "secret-csrf", "https://tools.daviante.org") {
		t.Fatal("expected valid CSRF + Origin to pass")
	}

	if VerifyCSRF(req, "wrong-csrf", "https://tools.daviante.org") {
		t.Fatal("expected mismatched CSRF token to fail")
	}

	reqBadOrigin := httptest.NewRequest(http.MethodPost, "/api/history", nil)
	reqBadOrigin.Header.Set("Origin", "https://attacker.example")
	reqBadOrigin.Header.Set("X-CSRF-Token", "secret-csrf")
	if VerifyCSRF(reqBadOrigin, "secret-csrf", "https://tools.daviante.org") {
		t.Fatal("expected mismatched Origin to fail")
	}
}
