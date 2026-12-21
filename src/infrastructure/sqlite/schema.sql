CREATE TABLE habits (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0)
) STRICT;

CREATE TABLE versions (
    habit_id TEXT NOT NULL REFERENCES habits(id),
    version INTEGER NOT NULL CHECK (version > 0),
    starts_on TEXT NOT NULL,
    rule TEXT NOT NULL CHECK (json_valid(rule)),
    PRIMARY KEY (habit_id, version),
    UNIQUE (habit_id, starts_on)
) STRICT;

CREATE TABLE days (
    day TEXT PRIMARY KEY,
    coverage TEXT NOT NULL CHECK (coverage IN ('known', 'unknown'))
) STRICT;

CREATE TABLE occurrences (
    id TEXT PRIMARY KEY,
    habit_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    planned_day TEXT NOT NULL REFERENCES days(day),
    FOREIGN KEY (habit_id, version) REFERENCES versions(habit_id, version)
) STRICT;

CREATE INDEX plan_by_day ON occurrences(planned_day, habit_id, version);

CREATE TABLE operations (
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
    type TEXT NOT NULL CHECK (type IN ('complete', 'reopen')),
    effective_day TEXT NOT NULL,
    instant_utc TEXT NOT NULL,
    UNIQUE (occurrence_id, sequence)
) STRICT;

CREATE INDEX activity_by_day ON events(effective_day, occurrence_id);
-- ORBT identifica o arquivo antes de aplicar novas migrações.
PRAGMA application_id = 0x4f524254;
PRAGMA user_version = 1;
