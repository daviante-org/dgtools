# Stage 1: Build Vue 3 SPA (arch-independent static assets, built natively on host)
FROM --platform=$BUILDPLATFORM node:26-alpine AS frontend-builder
WORKDIR /app
RUN npm install -g pnpm@9.11.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Stage 2: Build Go API + Static SPA Server (native cross-compile, no QEMU needed)
FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS backend-builder
ARG TARGETOS
ARG TARGETARCH
WORKDIR /src
RUN apk add --no-cache ca-certificates tzdata
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ .
RUN CGO_ENABLED=0 GOOS=${TARGETOS:-linux} GOARCH=${TARGETARCH:-amd64} go build -trimpath -ldflags="-s -w" -o /out/dgtools ./cmd/server \
  && mkdir -p /out/data

# Stage 3: Minimal Rootless Single Image (Debian 13 Distroless)
# Boots in Open mode by default; configure Open or SSO+MySQL at /setup using the one-time token printed in logs.
FROM gcr.io/distroless/static-debian13:nonroot
COPY --from=backend-builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=backend-builder /out/dgtools /dgtools
COPY --from=backend-builder --chown=65532:65532 /out/data /data
COPY --from=frontend-builder /app/dist /web

ENV PORT=8080
ENV STATIC_DIR=/web
ENV DATA_DIR=/data

VOLUME ["/data"]
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/dgtools"]
