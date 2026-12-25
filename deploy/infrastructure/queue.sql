BEGIN;
CREATE TABLE IF NOT EXISTS hub_jobs (
  org_id text NOT NULL CHECK(length(org_id) BETWEEN 1 AND 200),
  job_id uuid NOT NULL DEFAULT gen_random_uuid(),
  dedupe text NOT NULL CHECK(length(dedupe) BETWEEN 1 AND 256),
  kind text NOT NULL CHECK(length(kind) BETWEEN 1 AND 80),
  payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
  state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting','leased','done','failed','cancelled')),
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_id uuid,
  lease_end timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(org_id,job_id),
  UNIQUE(org_id,dedupe),
  CHECK ((state='leased' AND lease_id IS NOT NULL AND lease_end IS NOT NULL)
      OR (state<>'leased' AND lease_id IS NULL AND lease_end IS NULL))
);
ALTER TABLE hub_jobs ADD COLUMN IF NOT EXISTS received_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS hub_events_window ON hub_jobs(org_id,received_at) WHERE kind='event.v1';
CREATE INDEX IF NOT EXISTS hub_jobs_ready ON hub_jobs(org_id,available_at,job_id) WHERE state='waiting';
CREATE INDEX IF NOT EXISTS hub_jobs_expired ON hub_jobs(org_id,lease_end) WHERE state='leased';
CREATE TABLE IF NOT EXISTS hub_cache (
  org_id text NOT NULL, key text NOT NULL CHECK(length(key) BETWEEN 1 AND 256),
  value jsonb NOT NULL, expires_at timestamptz NOT NULL,
  PRIMARY KEY(org_id,key)
);
CREATE INDEX IF NOT EXISTS hub_cache_expiry ON hub_cache(org_id, expires_at);
ALTER TABLE hub_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_cache ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS jobs_scope ON hub_jobs;
DROP POLICY IF EXISTS cache_scope ON hub_cache;
CREATE POLICY jobs_scope ON hub_jobs USING (org_id = nullif(current_setting('hub.org_id',true),''));
CREATE POLICY cache_scope ON hub_cache USING (org_id = nullif(current_setting('hub.org_id',true),''));
COMMIT;
