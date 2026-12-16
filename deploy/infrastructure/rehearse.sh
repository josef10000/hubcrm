#!/bin/sh
# Use with synthetic staging fixtures only. Role grants are provisioned for one container.
set -eu
cd "$(dirname "$0")"
test "${HUB_ALLOW_FIXTURES:-}" = yes || { echo 'Set HUB_ALLOW_FIXTURES=yes on staging only' >&2; exit 1; }
file="$(mktemp "$PWD/backups/fixture.XXXXXX")"
token="$(openssl rand -hex 32)"
role="import_$(openssl rand -hex 8)"
cleanup() {
  rm -f "$file" "$file.pass"
  docker compose exec -T db psql -U postgres -d hub -v ON_ERROR_STOP=1 -c "REVOKE SELECT, INSERT ON hub_documents,hub_migration_runs FROM $role; DROP ROLE $role;"
}
echo '{"path":"organizations/'"$role"'/products/example","data":{"$hub":"map","fields":{"title":"Ensaio","price":1250}}}' > "$file"
node validate.mjs firestore "$file" "$role" products
umask 077
printf '%s\n' "$token" > "$file.pass"
chmod 444 "$file" "$file.pass"
docker compose exec -T db psql -U postgres -d hub -v ON_ERROR_STOP=1 <<SQL
BEGIN;
CREATE ROLE $role LOGIN PASSWORD '$token' VALID UNTIL 'tomorrow';
GRANT SELECT, INSERT ON hub_documents, hub_migration_runs TO $role;
COMMIT;
SQL
trap cleanup EXIT
network="$(docker network ls --filter label=com.docker.compose.project="${COMPOSE_PROJECT_NAME:-hub-staging}" --filter label=com.docker.compose.network=private -q)"
docker run --rm --network "$network" --user node --read-only --cap-drop ALL --security-opt no-new-privileges \
  -e PGHOST=db -e PGDATABASE=hub -e PGUSER="$role" \
  --mount "type=bind,src=$file,dst=/tmp/fixture,readonly" \
  --mount "type=bind,src=$file.pass,dst=/tmp/pass,readonly" \
  "${COMPOSE_PROJECT_NAME:-hub-staging}-api" sh -ec '
    export PGPASSWORD="$(cat /tmp/pass)"
    node migrate.mjs import /tmp/fixture "$PGUSER" products
    node migrate.mjs verify /tmp/fixture "$PGUSER" products'
