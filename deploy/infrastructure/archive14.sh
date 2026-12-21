#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
: "${RESTIC_REPOSITORY:?Configure um repositório Restic já inicializado}"
: "${RESTIC_PASSWORD_FILE:?Indique o arquivo de senha}"
test -s "$RESTIC_PASSWORD_FILE"
command -v restic >/dev/null
dump=$(sh ./backup.sh)
sha256sum -c "$dump.sha256"
restic backup --tag hub-staging "$dump" "$dump.sha256"
restic check
