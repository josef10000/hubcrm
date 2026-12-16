#!/bin/sh
# Use only with disposable fixtures. Creates two jobs in a random organization.
set -eu
cd "$(dirname "$0")"
test "${HUB_ALLOW_FIXTURES:-}" = yes || { echo 'Set HUB_ALLOW_FIXTURES=yes on staging only' >&2; exit 1; }
network="$(docker network ls --filter label=com.docker.compose.project="${COMPOSE_PROJECT_NAME:-hub-staging}" --filter label=com.docker.compose.network=private -q)"
test -n "$network"
test -d ../data-service/node_modules/pg
tar cf - postgres.mjs queue.integration.mjs -C ../data-service node_modules |
  docker run --rm -i --user node --read-only --cap-drop ALL --security-opt no-new-privileges \
    --mount "type=bind,src=$PWD/secrets/worker,dst=/run/secrets/worker,readonly" \
    --tmpfs /tmp:size=64m,mode=1777 --network "$network" node:22-alpine sh -ec 'cd /tmp; tar xf -; node queue.integration.mjs'
