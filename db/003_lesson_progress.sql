CREATE TABLE IF NOT EXISTS lesson_progress (
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  position_seconds integer NOT NULL DEFAULT 0 CHECK (position_seconds >= 0),
  completed boolean NOT NULL DEFAULT false,
  last_played_at timestamptz,
  completion_updated_at timestamptz,
  PRIMARY KEY (course_id, lesson_id)
);
