# Contributing & Local Development

## Prerequisites

- **Node.js** 26+
- **pnpm** 9.11+ (`corepack enable`)
- **Go** 1.27+ (for backend development)
- **MySQL** 8.4 (optional — only needed when testing SSO + MySQL mode)

## Running Locally

### Frontend (Vue 3 + Vite)

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The dev server starts on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8080`.

### Backend (Go API)

```bash
cd backend
go run ./cmd/server
```

By default the backend listens on `:8080`, stores runtime config in `./data/config.json`, and boots in Open mode with a one-time setup token printed to stdout.

## Running Checks

Before opening a pull request, verify that all CI checks pass:

```bash
# Frontend
pnpm lint
pnpm test -- --run
pnpm typecheck
pnpm build

# Backend
cd backend
go vet ./...
go test -race -v ./...
```

## Adding a New Tool

1. Scaffold the tool directory:
   ```bash
   pnpm script:create:tool
   ```
2. Register the tool in `src/tools/index.ts`.
3. Add a guide entry for the new tool's path in `src/data/tool-guides.json`.
   - `src/data/tool-guides.test.ts` automatically verifies that every registered tool has a matching guide entry.
4. Run `pnpm lint`, `pnpm test -- --run`, and `pnpm typecheck` to validate your changes.
