#!/bin/sh
# Run on the VPS with restic, sqlite3 and a separate, initialized repository.
set -eu
umask 077
: "${MEDIA_STATE:?}" "${MEDIA_PATH:?}" "${RESTIC_REPOSITORY:?}"
test "$(cat "$MEDIA_PATH/.hub-storage")" = hub-media
test -f "$MEDIA_STATE/ingest.sqlite"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
sqlite3 "$MEDIA_STATE/ingest.sqlite" ".backup '$tmp/ingest.sqlite'"
test "$(sqlite3 "$tmp/ingest.sqlite" 'pragma integrity_check')" = ok
for file in sources.json capacity.json;do
 if test -f "$MEDIA_STATE/$file";then cp "$MEDIA_STATE/$file" "$tmp/";fi
done
restic backup --tag hub-media "$tmp" "$MEDIA_PATH/video" "$MEDIA_PATH/audio" "$MEDIA_PATH/books" "$MEDIA_PATH/podcasts"
restic check
touch "$MEDIA_STATE/backup-verified"
