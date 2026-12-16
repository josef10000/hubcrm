#!/bin/sh
set -eu
cd "$(dirname "$0")"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
cp ../data-service/package*.json ../data-service/*.mjs "$build/"
npm ci --prefix "$build" --omit=dev --ignore-scripts --no-audit --no-fund
# All dependencies of the locked pg client are JS. No application secrets copied.
docker build -t "${COMPOSE_PROJECT_NAME:-hub-staging}-api" -f - "$build" <<'DOCKERFILE'
FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node . .
USER node
CMD ["node","server.mjs"]
DOCKERFILE
