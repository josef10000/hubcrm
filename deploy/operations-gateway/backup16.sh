#!/bin/sh
set -eu
cd "$(dirname "$0")"
marker="$(pwd)/.backup-health"
mkdir -p "$marker"
chmod 755 "$marker"
cd ../infrastructure
file=$(sh backup.sh)
sha256sum --check "$file.sha256"
: > "$marker/verified"
