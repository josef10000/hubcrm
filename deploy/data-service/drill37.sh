#!/bin/sh
# Run from the data-service compose directory. Never switch the live database.
set -eu
cd "$(dirname "$0")"
dump=$(./backup.sh)
target="hub_test_$(date -u +%Y%m%d%H%M%S)_$$"
db(){ docker compose exec -T db "$@"; }
db createdb -U hub "$target"
trap 'db dropdb -U hub "$target"' EXIT
db pg_restore -U hub --exit-on-error -d "$target" < "$dump"
db psql -X -U hub -d "$target" -v ON_ERROR_STOP=1 -c 'SELECT count(*) AS restored_documents FROM hub_documents' -c 'SELECT count(*) AS migrations FROM hub_migration_runs'
printf 'Verified %s in %s\n' "$dump" "$target"
