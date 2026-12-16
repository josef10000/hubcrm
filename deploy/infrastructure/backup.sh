#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
mkdir -p backups
file="backups/hub-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
trap 'rm -f "$file.part"' EXIT
docker compose exec -T db pg_dump -U postgres -d hub --format=custom --exclude-table-data=hub_cache > "$file.part"
docker compose exec -T db pg_restore --list < "$file.part" >/dev/null
mv "$file.part" "$file"
sha256sum "$file" > "$file.sha256"
printf '%s\n' "$file"
