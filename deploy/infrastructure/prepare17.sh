#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
sh prepare14.sh
if [ ! -e secrets/meili ];then
 (set -C; openssl rand -hex 32 >secrets/meili)
fi
grep -Eq '^[0-9a-f]{64}$' secrets/meili
chmod 444 secrets/meili
docker compose -f compose.yaml -f observe14.yaml -f observe17.yaml --profile queue --profile search config --quiet
