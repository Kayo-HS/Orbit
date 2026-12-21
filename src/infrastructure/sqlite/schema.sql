CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0)
) STRICT;

CREATE TABLE IF NOT EXISTS versions (
    habit_id TEXT NOT NULL REFERENCES habits(id),
    version INTEGER NOT NULL CHECK (version > 0),
    starts_on TEXT NOT NULL,
    rule TEXT NOT NULL CHECK (json_valid(rule)),
    PRIMARY KEY (habit_id, version),
    UNIQUE (habit_id, starts_on)
) STRICT;

CREATE TABLE IF NOT EXISTS days (
    day TEXT PRIMARY KEY,
    coverage TEXT NOT NULL CHECK (coverage IN ('known', 'unknown'))
) STRICT;

CREATE TABLE occurrences (
    id TEXT PRIMARY KEY,
    habit_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    kind TEXT NOT NULL DEFAULT 'daily' CHECK (kind IN ('daily', 'slot', 'extra')),
    planned_day TEXT REFERENCES days(day),
    week_start TEXT,
    position INTEGER,
    CHECK (kind = 'slot' OR planned_day IS NOT NULL),
    CHECK (kind <> 'slot' OR (week_start IS NOT NULL AND position IS NOT NULL AND position > 0)),
    UNIQUE (habit_id, version, week_start, position),
    FOREIGN KEY (habit_id, version) REFERENCES versions(habit_id, version)
) STRICT;

CREATE INDEX plan_by_day ON occurrences(planned_day, habit_id, version);

CREATE TABLE IF NOT EXISTS operations (
    revision INTEGER PRIMARY KEY,
    request_key TEXT NOT NULL UNIQUE,
    request TEXT NOT NULL,
    result TEXT NOT NULL
) STRICT;

CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    revision INTEGER NOT NULL REFERENCES operations(revision),
    occurrence_id TEXT NOT NULL REFERENCES occurrences(id),
    sequence INTEGER NOT NULL CHECK (sequence > 0),
    type TEXT NOT NULL CHECK (type IN ('complete', 'reopen', 'correct')),
    effective_day TEXT NOT NULL,
    instant_utc TEXT NOT NULL,
    target_sequence INTEGER,
    CHECK ((type = 'correct') = (target_sequence IS NOT NULL)),
    CHECK (target_sequence < sequence),
    UNIQUE (occurrence_id, sequence),
    UNIQUE (occurrence_id, target_sequence),
    FOREIGN KEY (occurrence_id, target_sequence) REFERENCES events(occurrence_id, sequence)
) STRICT;

CREATE INDEX activity_by_day ON events(effective_day, occurrence_id);
-- ORBT identifica o arquivo antes de aplicar novas migrações.
PRAGMA application_id = 0x4f524254;
PRAGMA user_version = 2;
