CREATE TABLE rooms (
  code TEXT PRIMARY KEY,
  team_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'generating', 'revealed')),
  host_member_id TEXT,
  recap TEXT,
  reveal_count INTEGER NOT NULL DEFAULT 0,
  regen_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  room_code TEXT NOT NULL REFERENCES rooms (code) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  answers JSONB,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX members_room_name ON members (room_code, LOWER(name));

CREATE TABLE awards (
  member_id TEXT PRIMARY KEY REFERENCES members (id) ON DELETE CASCADE,
  room_code TEXT NOT NULL REFERENCES rooms (code) ON DELETE CASCADE,
  title TEXT NOT NULL,
  citation TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX awards_room ON awards (room_code);
