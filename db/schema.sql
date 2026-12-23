CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name VARCHAR(60) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS posts_created_at_idx
  ON posts (created_at DESC);

CREATE TABLE IF NOT EXISTS task_log (
  id TEXT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  content TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name VARCHAR(60) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS task_log_created_at_idx
  ON task_log (created_at DESC);

INSERT INTO task_log (
  id,
  title,
  content,
  author_id,
  author_name,
  created_at,
  updated_at,
  version
)
VALUES (
  '6b2a3c537f55fac450968e7e',
  'hiaaa',
  'my contorl',
  '6b2a3c147f55fac450968e6f',
  'ranjith',
  '2026-12-22T09:01:07.366Z',
  '2026-12-22T09:01:07.366Z',
  0
)
ON CONFLICT (id) DO NOTHING;
