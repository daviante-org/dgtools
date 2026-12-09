package auth

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"golang.org/x/oauth2"
)

// NewOIDCContext attaches an HTTP client that honors SSL_CERT_FILE on all OSes
// (including Windows, where Go's default transport only reads the system root store).
func NewOIDCContext(parent context.Context) context.Context {
	client := newHTTPClient()
	ctx := oidc.ClientContext(parent, client)
	return context.WithValue(ctx, oauth2.HTTPClient, client)
}

func newHTTPClient() *http.Client {
	certFile := strings.TrimSpace(os.Getenv("SSL_CERT_FILE"))
	if certFile == "" {
		return &http.Client{Timeout: 15 * time.Second}
	}
	pemData, err := os.ReadFile(certFile)
	if err != nil || len(pemData) == 0 {
		return &http.Client{Timeout: 15 * time.Second}
	}
	pool, err := x509.SystemCertPool()
	if err != nil || pool == nil {
		pool = x509.NewCertPool()
	}
	pool.AppendCertsFromPEM(pemData)

	tr := http.DefaultTransport.(*http.Transport).Clone()
	tr.TLSClientConfig = &tls.Config{
		MinVersion: tls.VersionTLS12,
		RootCAs:    pool,
	}
	return &http.Client{
		Transport: tr,
		Timeout:   15 * time.Second,
	}
}
