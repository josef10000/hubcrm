CREATE TABLE IF NOT EXISTS hub_documents (
  path text PRIMARY KEY CHECK (length(path) BETWEEN 3 AND 1500),
  org_id text,
  parent text NOT NULL,
  id text NOT NULL,
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hub_documents_parent ON hub_documents(parent,id);
CREATE INDEX IF NOT EXISTS hub_documents_org ON hub_documents(org_id);
CREATE TABLE IF NOT EXISTS hub_migration_runs (
  id text PRIMARY KEY,
  completed_at timestamptz NOT NULL DEFAULT now(),
  document_count bigint NOT NULL,
  sha256 text NOT NULL
);
