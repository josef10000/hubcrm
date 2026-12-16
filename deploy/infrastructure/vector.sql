-- Optional. Only apply to an image shipping pgvector for PostgreSQL 17.
BEGIN;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS hub_embeddings (
  org_id text NOT NULL,
  source_id text NOT NULL,
  model text NOT NULL,
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  embedding vector(384) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(org_id,source_id,model)
);
ALTER TABLE hub_embeddings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS embedding_scope ON hub_embeddings;
CREATE POLICY embedding_scope ON hub_embeddings USING (org_id=nullif(current_setting('hub.org_id',true),''));
CREATE INDEX IF NOT EXISTS hub_embedding_cosine ON hub_embeddings USING hnsw (embedding vector_cosine_ops);
COMMIT;
