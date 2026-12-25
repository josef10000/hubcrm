#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
mkdir -p secrets backups
chmod 700 secrets backups
for role in admin app worker signing events; do
  file=secrets/$role
  if [ ! -e "$file" ]; then
    (set -C; openssl rand -hex 32 > "$file")
  fi
  grep -Eq '^[a-f0-9]{64}$' "$file" || exit 1
  # Compose mounts individual files into containers with different UIDs.
  # The parent directory on the host stays owner-only.
  chmod 444 "$file"
done
install -m 444 ../data-service/schema.sql secrets/001-documents.sql
install -m 444 queue.sql secrets/002-queue.sql
install -m 555 roles.sh secrets/003-roles.sh
docker compose config --quiet
