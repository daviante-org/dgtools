# Installation Guide

DGTools is distributed as a single multi-architecture container image (`linux/amd64` and `linux/arm64`) on GitHub Container Registry:

```text
ghcr.io/daviante-org/dgtools
```

Available image tags:
- `:latest` — latest stable release
- `:<version>` — pinned semantic version (e.g. `:1.0.0`)
- `:<major>.<minor>` — minor release track (e.g. `:1.0`)
- `:sha-<short>` — commit-pinned build

---

## Container Configuration

The container uses the following runtime environment variables. All application settings (mode, MySQL connection, OIDC provider, retention limits) are configured through the `/setup` web UI and persisted in `/data/config.json`.

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8080` | HTTP or HTTPS listen port inside the container |
| `STATIC_DIR` | `/web` | Directory containing the built Vue SPA |
| `DATA_DIR` | `/data` | Persistent directory where `config.json` is stored |
| `TLS_CERT_FILE` | *(empty)* | Optional path to a PEM certificate file to serve HTTPS directly (TLS 1.2+) |
| `TLS_KEY_FILE` | *(empty)* | Optional path to the matching PEM private key file (required if `TLS_CERT_FILE` is set) |

Always mount a persistent volume at `/data` so your configuration and encryption key survive container upgrades.

---

## Option 1: Standalone Container (Open Mode)

### Docker

```bash
docker run -d \
  --name dgtools \
  --restart unless-stopped \
  -p 8080:8080 \
  -v dgtools-data:/data \
  ghcr.io/daviante-org/dgtools:latest
```

### Podman

```bash
podman run -d \
  --name dgtools \
  --restart unless-stopped \
  -p 8080:8080 \
  -v dgtools-data:/data \
  ghcr.io/daviante-org/dgtools:latest
```

Retrieve the one-time setup token from the logs to complete initial setup at `http://localhost:8080/setup`:

```bash
docker logs dgtools
# or
podman logs dgtools
```

---

## Option 2: Docker Compose (with MySQL 8.4 for SSO & History)

### Using the published GHCR image

Create a `compose.yaml` file:

```yaml
services:
  app:
    image: ghcr.io/daviante-org/dgtools:latest
    restart: unless-stopped
    depends_on:
      mysql:
        condition: service_healthy
    ports:
      - "${APP_PORT:-8080}:8080"
    environment:
      PORT: 8080
      STATIC_DIR: /web
      DATA_DIR: /data
    volumes:
      - app_data:/data

  mysql:
    image: mysql:8.4
    restart: unless-stopped
    environment:
      MYSQL_DATABASE: ${MYSQL_DATABASE:-dgtools}
      MYSQL_USER: ${MYSQL_USER:-dgtools}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u", "root", "-p${MYSQL_ROOT_PASSWORD}"]
      interval: 10s
      timeout: 5s
      retries: 10

volumes:
  app_data:
  mysql_data:
```

Create a `.env` file alongside `compose.yaml` (see [`.env.example`](../.env.example)):

```env
APP_PORT=8080
MYSQL_DATABASE=dgtools
MYSQL_USER=dgtools
MYSQL_PASSWORD=replace_with_strong_password
MYSQL_ROOT_PASSWORD=replace_with_strong_root_password
```

Start the stack and read the one-time setup token:

```bash
docker compose up -d
docker compose logs app
```

### Building from source

The repository's [`docker-compose.yml`](../docker-compose.yml) builds the container locally from [`Dockerfile`](../Dockerfile):

```bash
cp .env.example .env
# Edit .env with strong passwords
docker compose up -d --build
docker compose logs app
```

---

## Using an External MySQL 8.x Server

If you already run MySQL 8.0+ or 8.4+, create a dedicated database and least-privilege user before completing `/setup`:

```sql
CREATE DATABASE IF NOT EXISTS dgtools
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'dgtools'@'%' IDENTIFIED BY 'replace_with_strong_password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON dgtools.* TO 'dgtools'@'%';
FLUSH PRIVILEGES;
```

DGTools automatically runs schema migrations when you save `/setup` and on subsequent startups.

---

## HTTPS Configuration

### Option A: Direct HTTPS (Built-in TLS)

To serve HTTPS directly from the container without a reverse proxy, mount your PEM certificate and private key and set `TLS_CERT_FILE` and `TLS_KEY_FILE` (TLS 1.2+ with HTTP/2 enabled automatically):

```bash
docker run -d \
  --name dgtools \
  --restart unless-stopped \
  -p 8443:8443 \
  -e PORT=8443 \
  -e TLS_CERT_FILE=/certs/tls.crt \
  -e TLS_KEY_FILE=/certs/tls.key \
  -v dgtools-data:/data \
  -v /path/to/certs:/certs:ro \
  ghcr.io/daviante-org/dgtools:latest
```

Make sure the mounted certificate and key are readable by UID `65532` (`nonroot`).

### Option B: Reverse Proxy (HTTPS)

For production deployments behind an existing proxy, terminate TLS in front of DGTools and forward standard proxy headers to port `8080`.

### Nginx example

```nginx
server {
    listen 443 ssl http2;
    server_name tools.example.com;

    # ssl_certificate / ssl_certificate_key ...

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Caddy example

```caddy
tools.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

---

## Upgrading & Backups

### Backups

Back up two items before major upgrades:
1. `/data/config.json` (contains your mode, OIDC/MySQL config, and the AES-256-GCM key used to decrypt stored refresh tokens).
2. The `dgtools` MySQL database (if running in SSO + MySQL mode).

### Upgrading

```bash
docker compose pull app
docker compose up -d app
```

Any new database migrations are applied automatically on startup.
