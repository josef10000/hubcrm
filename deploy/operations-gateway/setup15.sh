#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
case "${1:-check}" in
 init)
  test "$#" = 4
  test -t 0
  printf 'Token de pareamento (oculto): ' >&2
  saved=$(stty -g)
  trap 'stty "$saved"' EXIT
  trap 'exit 1' INT TERM HUP
  stty -echo
  IFS= read -r token
  stty "$saved"
  printf '\n' >&2
  printf '%s' "$token" | node setup15.mjs "$@"
  unset token
  ;;
 check|start)
  unset HUB_MEMORY_READ_TOKEN HUB_MEMORY_AGENTS HUB_MEMORY_OWNER_UID HUB_MEMORY_ENABLED HUB_MEMORY_WRITE_TOKEN
  HUB_MEMORY_ADMIN_TOKEN=${HUB_MEMORY_ADMIN_TOKEN:-}
  test "${#HUB_MEMORY_ADMIN_TOKEN}" -ge 32 || { echo "Configure uma chave administrativa independente no cofre." >&2; exit 1; }
  node setup15.mjs check
  docker compose -f compose.yaml -f ai-memory.compose.yaml config --quiet
  if [ "${1:-check}" = start ]; then
    node setup15.mjs pair
    docker compose -f compose.yaml -f ai-memory.compose.yaml up -d --build --wait --wait-timeout 180
    docker compose -f compose.yaml -f ai-memory.compose.yaml exec -T ai-memory ai-memory healthcheck
  fi
  ;;
 *) exit 2;;
esac
