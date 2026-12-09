package main

import (
	"context"
	"crypto/tls"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/daviante-org/dgtools/backend/internal/auth"
	"github.com/daviante-org/dgtools/backend/internal/config"
	"github.com/daviante-org/dgtools/backend/internal/crypto"
	"github.com/daviante-org/dgtools/backend/internal/db"
	"github.com/daviante-org/dgtools/backend/internal/handlers"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("invalid configuration", "err", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	var store *db.Store
	var authSvc *auth.Service
	var setupToken string

	if cfg.SSOAndHistoryEnabled {
		cipher, err := crypto.NewCipher(cfg.TokenEncryptionKey)
		if err != nil {
			logger.Error("failed to initialize encryption cipher", "err", err)
			os.Exit(1)
		}

		store, err = db.Open(cfg.MySQLDSN)
		if err != nil {
			logger.Error("failed to connect to MySQL", "err", err)
			os.Exit(1)
		}

		if cfg.AutoMigrate {
			migCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
			if err := store.AutoMigrate(migCtx); err != nil {
				cancel()
				_ = store.Close()
				logger.Error("database migration failed", "err", err)
				os.Exit(1)
			}
			cancel()
			logger.Info("database migrations applied")
		}

		oidcCtx, cancelOIDC := context.WithTimeout(ctx, 15*time.Second)
		authSvc, err = auth.NewService(oidcCtx, cfg, store, cipher)
		cancelOIDC()
		if err != nil {
			_ = store.Close()
			logger.Error("failed to initialize OIDC provider", "err", err)
			os.Exit(1)
		}

		logger.Info("mode configured", "mode", "sso_mysql", "setupCompleted", cfg.SetupCompleted)
	} else {
		if !cfg.SetupCompleted {
			token, err := config.GenerateRandomHex(24)
			if err != nil {
				logger.Error("failed to generate setup token", "err", err)
				os.Exit(1)
			}
			setupToken = token
			logger.Info("mode configured", "mode", "open", "setupCompleted", false)
			fmt.Printf("\n====================================================================\n")
			fmt.Printf("  DGTools First-Run Setup (/setup)\n")
			fmt.Printf("  One-Time Setup Token: %s\n", setupToken)
			fmt.Printf("  App is running in Open mode. Visit /setup to configure or lock.\n")
			fmt.Printf("====================================================================\n\n")
		} else {
			logger.Info("mode configured", "mode", "open", "setupCompleted", true)
		}
	}

	api := handlers.NewAPI(cfg, store, authSvc)
	api.ConfigureSetup(ctx, logger, setupToken)
	api.StartRetentionLoop()
	defer api.Close()

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           api.Router(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	if cfg.TLSEnabled() {
		srv.TLSConfig = &tls.Config{
			MinVersion: tls.VersionTLS12,
		}
	}

	go func() {
		if cfg.TLSEnabled() {
			logger.Info("dgtools server listening", "scheme", "https", "addr", srv.Addr, "dataDir", cfg.DataDir)
			if err := srv.ListenAndServeTLS(cfg.TLSCertFile, cfg.TLSKeyFile); err != nil && err != http.ErrServerClosed {
				logger.Error("server listen failed", "err", err)
				stop()
			}
			return
		}
		logger.Info("dgtools server listening", "scheme", "http", "addr", srv.Addr, "dataDir", cfg.DataDir)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("server listen failed", "err", err)
			stop()
		}
	}()

	<-ctx.Done()
	logger.Info("shutting down server")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}
