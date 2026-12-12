#!/bin/sh
set -eu
umask 077
mkdir -p backups
file="backups/hub-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose exec -T db pg_dump -U hub -d hub --format=custom > "$file"
docker compose exec -T db pg_restore --list < "$file" > /dev/null
printf '%s\n' "$file"
