# Setup & SSO Configuration Guide

On first boot (when `/data/config.json` does not exist), DGTools starts in **Open Mode** and prints a one-time **Setup Token** to stdout:

```text
========================================================================
  DGTools — First-Time Setup Required
  Open /setup in your browser and enter this one-time Setup Token:

    <64-character hex token>
========================================================================
```

Retrieve it with:

```bash
docker logs dgtools
# or with Compose:
docker compose logs app
```

Open `http://<your-host>:8080/setup` in your browser to configure the instance.

---

## Mode 1: Open Mode

Choose **Open Mode** if you do not need user accounts, SSO, or database-backed history.

1. Enter the one-time **Setup Token**.
2. Select **Open Mode**.
3. Click **Save & Finish Setup**.

DGTools writes `/data/config.json` (`0600`) and permanently locks `/setup` (`410 Gone`). All 86 tools remain accessible without sign-in.

---

## Mode 2: SSO + MySQL Mode

Choose **SSO + MySQL Mode** to enable OpenID Connect authentication, cross-device preference sync, active session management, and the Usage & History Dashboard (`/history`).

### Step 1: Configure Your OIDC Provider

Create a new **Confidential** (Web Application) OIDC client in your identity provider (Keycloak, Authentik, Okta, Microsoft Entra ID, Google, etc.) with:

| Setting | Value |
| --- | --- |
| **Client Type** | Confidential (Client ID + Client Secret) |
| **Grant Type** | Authorization Code |
| **PKCE** | `S256` (enabled automatically by DGTools) |
| **Redirect / Callback URI** | `https://<your-domain>/api/auth/callback` (or `http://localhost:8080/api/auth/callback` for local testing) |
| **Post-Logout Redirect URI** | `https://<your-domain>/` |
| **Scopes** | `openid`, `profile`, `email` (add `offline_access` to enable encrypted refresh tokens) |

#### Provider Issuer URL examples

- **Keycloak**: `https://sso.example.com/realms/<realm-name>`
- **Authentik**: `https://auth.example.com/application/o/<app-slug>/`
- **Okta**: `https://<your-org>.okta.com/oauth2/default`
- **Microsoft Entra ID**: `https://login.microsoftonline.com/<tenant-id>/v2.0`
- **Google**: `https://accounts.google.com`

### Step 2: Complete the `/setup` Wizard

1. Paste the one-time **Setup Token** from container logs.
2. Select **SSO + MySQL Mode**.
3. Fill in the **MySQL Connection** fields:
   - **Host**: `mysql` (when using Docker Compose) or your external MySQL hostname/IP
   - **Port**: `3306`
   - **Database**: `dgtools`
   - **Username / Password**: your MySQL application user credentials
   - **TLS Mode**: `preferred`, `true` (recommended for production), `skip-verify`, or `false`
   - Click **Test MySQL** to verify connectivity before saving.
4. Fill in the **OIDC Provider** fields:
   - **Issuer URL**: your provider's OIDC issuer URL (must serve `/.well-known/openid-configuration`)
   - **Client ID** and **Client Secret**
   - **Public App URL**: the exact externally reachable URL of DGTools without a trailing slash (e.g. `https://tools.example.com`)
   - **Scopes**: space-separated scopes (default: `openid profile email`)
   - **Session Cookie Secure**: keep enabled for HTTPS deployments (disable only for plain HTTP `localhost` testing)
   - Click **Test OIDC** to verify discovery metadata before saving.
5. Configure **History Retention** (optional):
   - Maximum history entries per user (default `500`)
   - Retention window in days (default `90`)
6. Click **Save & Finish Setup**.

### What Happens When You Save

1. DGTools validates the MySQL connection and OIDC discovery endpoint.
2. Generates a 32-byte AES-256-GCM encryption key automatically.
3. Writes `/data/config.json` atomically with `0600` permissions.
4. Runs all MySQL schema migrations automatically.
5. Hot-reloads authentication and database middleware immediately — **no container restart required**.
6. Permanently locks `/setup` (`410 Gone`).

---

## Privacy & History Tiers

When signed in, DGTools records tool usage only after real user interaction (debounced input/change/submit events — never on opening a tool):

- **Usage-only tools (sensitive)**: tools handling secrets, credentials, or cryptographic material (JWT parser, encryption, password/token/key/OTP/basic-auth generators, bcrypt, HMAC, hashes, PDF signature checker, Wi-Fi QR) record only the tool path and timestamp. Input and output payloads are never persisted.
- **Standard tools**: record tool usage plus a compact input/output preview, viewable in the **History** drawer or at `/history`.
- **User controls**: every user can clear the current session, clear a specific tool's history, clear all history, or revoke active sessions from `/history`.

---

## Reconfiguring or Resetting Setup

Because `/setup` permanently locks after saving, changing settings later requires host access to the `/data` volume:

### Option A: Re-run the `/setup` wizard

```bash
docker stop dgtools
docker run --rm -v dgtools-data:/data alpine rm -f /data/config.json
docker start dgtools
docker logs dgtools   # read the new one-time Setup Token
```

> **Note:** Deleting `/data/config.json` generates a new AES-256-GCM key on the next setup. Existing encrypted OIDC refresh tokens in MySQL will be invalidated and users will simply sign in again.

### Option B: Edit `/data/config.json` in place

Keep the existing `encryption_key` field intact when modifying fields (such as `oidc.client_secret` or `mysql.host`) and restart the container.
