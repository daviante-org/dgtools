# DGTools

A self-hosted collection of **client-side developer utilities** bundled into a single, rootless container image (Go API + Vue 3 SPA), with optional **OIDC SSO** and **MySQL 8** history & preferences sync.

## Features

- **86 Developer Tools** across Crypto, Converters, Web, Images & Videos, Development, Network, Math, Measurement, Text, and Data — all executed locally in the browser.
- **Built-in Tool Guides** — every tool includes an expandable **How to use** panel with usage steps and examples.
- **Two Deployment Modes** configured via a one-time browser wizard at `/setup`:
  - **Open Mode** — zero database or login required; works out of the box.
  - **SSO + MySQL Mode** — OpenID Connect (PKCE S256) authentication, per-user preferences sync, active session management, and a Usage & History Dashboard (`/history`).
- **Privacy-First History**:
  - History is recorded only on actual user interaction (never on page open).
  - Sensitive tools (JWT, encryption, passwords, keys, tokens, OTP, basic auth, certificates) only record timestamped usage metadata — never input or output payloads.
  - Users can clear the current session, a single tool, or all history at any time.
- **Minimal Container Image** — multi-arch (`linux/amd64`, `linux/arm64`) distroless static image (`gcr.io/distroless/static-debian12:nonroot`) running as non-root.

## Quick Start

### Standalone (Open Mode)

```bash
docker run -d \
  --name dgtools \
  --restart unless-stopped \
  -p 8080:8080 \
  -v dgtools-data:/data \
  ghcr.io/daviante-org/dgtools:latest
```

Open `http://localhost:8080` to start using the tools immediately.

To lock Open Mode or configure SSO + MySQL, grab the one-time setup token from the container logs and visit `http://localhost:8080/setup`:

```bash
docker logs dgtools
```

### Docker Compose (with MySQL 8.4)

```bash
cp .env.example .env
# Edit .env to set strong MySQL passwords
docker compose up -d
docker compose logs app
```

Then visit `http://localhost:8080/setup` and enter the one-time token printed in the logs.

## Documentation

- [Installation Guide](docs/installation.md) — Docker, Podman, Docker Compose, reverse proxy, upgrades, and backups.
- [Setup & SSO Guide](docs/setup.md) — `/setup` wizard walkthrough, OIDC provider configuration (Keycloak, Authentik, Okta, Entra ID, Google), MySQL permissions, and resetting configuration.
- [Contributing & Local Development](CONTRIBUTING.md) — running frontend and backend locally, running tests, and adding new tools.

## Security Architecture

- **Client-side execution**: tool computations run in the browser; payloads are never sent to external third-party services.
- **One-time `/setup` lock**: `/setup` is protected by a cryptographically random one-time token printed only to stdout and permanently returns `410 Gone` once saved.
- **Session & token storage**: session cookies are `HttpOnly`, `SameSite=Lax`, and stored as SHA-256 hashes in MySQL; OIDC refresh tokens are encrypted at rest with AES-256-GCM using an auto-generated 32-byte key in `/data/config.json` (`0600`).

## License

Licensed under the [GNU General Public License v3.0](LICENSE).
