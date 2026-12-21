#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
sh prepare.sh
if [ ! -e secrets/dashboard ]; then
  (set -C; openssl rand -hex 32 > secrets/dashboard)
fi
if [ ! -e secrets/valkey.conf ]; then
  (set -C; {
    echo 'appendonly yes'
    echo 'maxmemory 256mb'
    echo 'maxmemory-policy noeviction'
    printf 'requirepass '
    openssl rand -hex 32
  } > secrets/valkey.conf)
fi
grep -Eq '^[0-9a-f]{64}$' secrets/dashboard
grep -Eq '^requirepass [0-9a-f]{64}$' secrets/valkey.conf
chmod 444 secrets/dashboard secrets/valkey.conf
docker compose -f compose.yaml -f observe14.yaml --profile queue config --quiet
