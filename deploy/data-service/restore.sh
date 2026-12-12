#!/bin/sh
set -eu
# Restores into a separate database, preserving the live database for comparison.
file=${1:?Usage: ./restore.sh backup.dump isolated_database}
target=${2:?Provide a new isolated database name}
case "$target" in hub|*[!a-z0-9_]*|'') echo 'Use a new lowercase isolated database name' >&2; exit 1;; esac
docker compose exec -T db createdb -U hub "$target"
docker compose exec -T db pg_restore -U hub -d "$target" --exit-on-error < "$file"
printf 'Restored into %s. Compare before switching.\n' "$target"
