#!/bin/sh
set -eu
cd "$(dirname "$0")"
file=${1:?Provide backups/hub-YYYYMMDDTHHMMSSZ-PID.dump}
target=${2:?Provide isolated target hub_restore_xxx}
printf '%s' "$file" | grep -Eq '^backups/hub-[0-9]{8}T[0-9]{6}Z-[0-9]+\.dump$' || exit 1
printf '%s' "$target" | grep -Eq '^hub_restore_[a-z0-9_]{1,40}$' || exit 1
test "$(sha256sum "$file")" = "$(cat "$file.sha256")" || { echo 'Checksum mismatch' >&2; exit 1; }
docker compose exec -T db createdb -U postgres "$target"
docker compose exec -T db pg_restore -U postgres -d "$target" --exit-on-error --single-transaction < "$file"
docker compose exec -T db psql -X -U postgres -d "$target" -v ON_ERROR_STOP=1 -c "
  SELECT (SELECT count(*) FROM hub_documents) AS documents,
    (SELECT count(*) FROM hub_jobs) AS jobs,
    (SELECT count(*) FROM hub_migration_runs) AS imports;"
echo "Restored into $target. Verify expected data before any cutover."
