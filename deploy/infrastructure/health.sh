#!/bin/sh
set -eu
cd "$(dirname "$0")"
docker compose ps
docker compose exec -T db psql -X -U postgres -d hub -v ON_ERROR_STOP=1 -Atc "
  SELECT json_build_object(
    'databaseBytes',pg_database_size(current_database()),
    'connections',(SELECT count(*) FROM pg_stat_activity WHERE datname=current_database()),
    'connectionLimit',current_setting('max_connections')::int,
    'pgvector',(SELECT extversion FROM pg_extension WHERE extname='vector'),
    'lastImport',(SELECT max(completed_at) FROM hub_migration_runs),
    'waiting',count(*) FILTER (WHERE state='waiting'),
    'leased',count(*) FILTER (WHERE state='leased'),
    'expired',count(*) FILTER (WHERE state='leased' AND lease_end<=now()),
    'failed',count(*) FILTER (WHERE state='failed')
  ) FROM hub_jobs;"
docker compose stats --no-stream
df -h backups
latest="$(find backups -name 'hub-*.dump' -type f | sort | tail -1)"
if [ -n "$latest" ]; then
  test "$(sha256sum "$latest")" = "$(cat "$latest.sha256")" || { echo 'Backup inválido' >&2; exit 1; }
  echo "Checksum válido para $latest"
else
  echo 'Nenhum backup local encontrado' >&2
fi
docker compose exec -T api node -e 'const start=Date.now();fetch("http://127.0.0.1:8092/health",{signal:AbortSignal.timeout(5000)}).then(async response=>{if(!response.ok||!(await response.json()).ready)process.exit(1); console.log(JSON.stringify({service:"data",latencyMs:Date.now()-start}))})'
