#!/bin/sh
set -eu
# Only during initialization, never give the data API the administrator key.
export APP_PASS="$(cat /run/secrets/app)"
export WORKER_PASS="$(cat /run/secrets/worker)"
psql -X -v ON_ERROR_STOP=1 -U postgres -d hub <<'SQL'
\getenv app_pass APP_PASS
\getenv worker_pass WORKER_PASS
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE ROLE hub_app LOGIN PASSWORD :'app_pass';
CREATE ROLE hub_worker LOGIN PASSWORD :'worker_pass';
GRANT SELECT, INSERT, UPDATE ON hub_documents TO hub_app;
GRANT SELECT, INSERT, UPDATE ON hub_jobs TO hub_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON hub_cache TO hub_worker;
GRANT DELETE ON hub_jobs TO hub_worker;
CREATE POLICY expire_events ON hub_jobs AS RESTRICTIVE FOR DELETE TO hub_worker
  USING (kind='event.v1' AND received_at < now() - interval '90 days');
COMMIT;
SQL
unset APP_PASS WORKER_PASS
