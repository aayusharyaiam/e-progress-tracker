CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY,
  firebase_uid text NOT NULL,
  source_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('video', 'playlist')),
  title text NOT NULL,
  lessons jsonb NOT NULL CHECK (jsonb_typeof(lessons) = 'array'),
  imported_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (firebase_uid, kind, source_id)
);
