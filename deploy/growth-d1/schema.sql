CREATE TABLE IF NOT EXISTS journey_events (
  org_id TEXT NOT NULL,
  id TEXT NOT NULL,
  site_id TEXT NOT NULL,
  visitor_key TEXT NOT NULL,
  session_key TEXT NOT NULL,
  day TEXT NOT NULL,
  quota_day TEXT NOT NULL,
  daily_limit INTEGER NOT NULL,
  occurred_at INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS journey_events_visitor ON journey_events (org_id, visitor_key, occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS journey_events_retention ON journey_events (received_at);

CREATE TABLE IF NOT EXISTS journey_quotas (
  day TEXT NOT NULL,
  org_id TEXT NOT NULL,
  site_id TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (day, org_id, site_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS journey_sessions (
  org_id TEXT NOT NULL,
  id TEXT NOT NULL,
  day TEXT NOT NULL,
  visitor_key TEXT NOT NULL,
  site_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  source TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  steps TEXT NOT NULL,
  PRIMARY KEY (org_id, id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS journey_sessions_day ON journey_sessions (org_id, day DESC, last_at DESC, id);

CREATE TABLE IF NOT EXISTS journey_daily (
  org_id TEXT NOT NULL,
  day TEXT NOT NULL,
  product_id TEXT NOT NULL,
  source TEXT NOT NULL,
  publication_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (org_id, day, product_id, source, publication_id, kind)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS journey_daily_product ON journey_daily (org_id, product_id, day);

-- These writes are atomic with the new event. The INSERT skips existing event IDs before the trigger runs.
CREATE TRIGGER IF NOT EXISTS journey_ingest AFTER INSERT ON journey_events BEGIN
  INSERT INTO journey_quotas VALUES (NEW.quota_day, '', '', 1), (NEW.day, NEW.org_id, NEW.site_id, 1)
    ON CONFLICT (day, org_id, site_id) DO UPDATE SET count = count + 1;

  SELECT RAISE(ABORT, 'journey_daily_limit') WHERE
    (SELECT count FROM journey_quotas WHERE day = NEW.quota_day AND org_id = '' AND site_id = '') > 5000 OR
    (SELECT count FROM journey_quotas WHERE day = NEW.day AND org_id = NEW.org_id AND site_id = NEW.site_id) > NEW.daily_limit;

  INSERT INTO journey_daily
    SELECT NEW.org_id, NEW.day, json_extract(NEW.payload, '$.productId'),
      coalesce(session.source, nullif(json_extract(NEW.payload, '$.source'), ''), 'direct'),
      coalesce(nullif(session.publication_id, ''), nullif(json_extract(NEW.payload, '$.publicationId'), ''),
        json_extract(NEW.payload, '$.content')),
      json_extract(NEW.payload, '$.kind'), 1, NEW.received_at
    FROM (SELECT 1)
    LEFT JOIN journey_sessions session ON session.org_id = NEW.org_id AND session.id = NEW.session_key
    WHERE json_extract(session.steps, '$.' || json_extract(NEW.payload, '$.kind')) IS NULL
  ON CONFLICT (org_id, day, product_id, source, publication_id, kind) DO UPDATE
    SET count = count + 1, updated_at = max(updated_at, excluded.updated_at);

  INSERT INTO journey_sessions VALUES (
    NEW.org_id, NEW.session_key, NEW.day, NEW.visitor_key, NEW.site_id,
    json_extract(NEW.payload, '$.sessionId'), json_extract(NEW.payload, '$.productId'),
    coalesce(nullif(json_extract(NEW.payload, '$.source'), ''), 'direct'),
    coalesce(nullif(json_extract(NEW.payload, '$.publicationId'), ''), json_extract(NEW.payload, '$.content')),
    NEW.occurred_at, NEW.occurred_at, json_object(json_extract(NEW.payload, '$.kind'), json('true'))
  ) ON CONFLICT (org_id, id) DO UPDATE SET
    publication_id = coalesce(nullif(publication_id, ''), excluded.publication_id),
    steps = json_patch(steps, excluded.steps),
    first_at = min(first_at, excluded.first_at),
    last_at = max(last_at, excluded.last_at);
END;
