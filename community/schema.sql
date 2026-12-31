-- The names players share. Nothing here says who anyone is: "who" is a scrambled random number their browser made up.
CREATE TABLE IF NOT EXISTS names (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pokemon INTEGER NOT NULL,
  name TEXT NOT NULL,
  same TEXT NOT NULL,
  -- waiting: not looked at yet, or reported since; yes: everyone sees it; no: never shown
  state TEXT NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'yes', 'no')),
  givers INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  made TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (pokemon, same)
);
CREATE INDEX IF NOT EXISTS names_shown ON names (pokemon, state, givers DESC);
CREATE INDEX IF NOT EXISTS names_waiting ON names (state, id);
CREATE TABLE IF NOT EXISTS hands (
  name_id INTEGER NOT NULL,
  who TEXT NOT NULL,
  did TEXT NOT NULL CHECK (did IN ('gave', 'reported')),
  PRIMARY KEY (name_id, did, who)
);
