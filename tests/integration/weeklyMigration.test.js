import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';
import { backupDatabase, restoreDatabase } from '../../src/infrastructure/sqlite/backup.js';

function temporaryPath() {
    return join(mkdtempSync(join(tmpdir(), 'orbit-week-')), 'fiction.sqlite');
}

// Esquema congelado de 6293ff4 para detectar regressões na leitura do formato original.
const originalSchema = `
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
`;

const day = '2028-03-01';
const occurrenceId = JSON.stringify(['read', 1, 'read', day]);
const command = { key: 'done', occurrenceId, day, instant: day + 'T12:00:00.000Z' };
const response = { occurrenceId, sequence: 1 };

function populate(path, schema = originalSchema) {
    const db = new DatabaseSync(path);
    db.exec(schema);
    const rule = { id: 'read', start: day, version: 1, type: 'daily' };
    db.exec("INSERT INTO habits VALUES ('read', 'Ler')");
    db.prepare("INSERT INTO versions VALUES ('read', 1, ?, ?)").run(day, JSON.stringify(rule));
    db.prepare("INSERT INTO days VALUES (?, 'known')").run(day);
    db.prepare("INSERT INTO occurrences(id, habit_id, version, planned_day) VALUES (?, 'read', 1, ?)").run(occurrenceId, day);
    const request = { type: 'complete', occurrenceId, day, instant: command.instant };
    db.prepare("INSERT INTO operations VALUES (7, 'done', ?, ?)")
        .run(JSON.stringify(request), JSON.stringify(response));
    db.prepare(`
        INSERT INTO events(id, revision, occurrence_id, sequence, type, effective_day, instant_utc)
        VALUES (12, 7, ?, 1, 'complete', ?, ?)
    `).run(occurrenceId, day, command.instant);
    db.close();
}

function verify(path, version) {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
        assert.equal(db.prepare('PRAGMA user_version').get().user_version, version);
        assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
        assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    } finally {
        db.close();
    }
}

test('criação direta prepara uma base v4 íntegra', () => {
    const path = temporaryPath();
    openStore(path).close();
    verify(path, 4);
});

test('v1 migra uma vez com crédito, identidade, revisão, resposta e sequência intactos', () => {
    const path = temporaryPath();
    populate(path);

    for (let attempt = 0; attempt < 2; attempt++) {
        const store = openStore(path);
        try {
            assert.deepEqual(store.complete(command), response);
            assert.equal(store.read(occurrenceId).creditDay, day);
            assert.equal(store.read(occurrenceId).version, 1);
            assert.deepEqual(store.read(occurrenceId).events, [
                { sequence: 1, type: 'complete', day, instant: command.instant }
            ]);
            assert.equal(store.dayTotals(day).completed, 1);
        } finally {
            store.close();
        }
        verify(path, 4);
        const audit = new DatabaseSync(path, { readOnly: true });
        assert.deepEqual(audit.prepare('SELECT id, revision FROM events').all().map(row => ({ ...row })),
            [{ id: 12, revision: 7 }]);
        audit.close();
    }
});

test('colisão durante migração preserva v1 e permite nova tentativa', () => {
    const path = temporaryPath();
    populate(path);
    const db = new DatabaseSync(path);
    db.exec('CREATE TABLE events_v1 (id INTEGER)');
    db.close();

    assert.throws(() => openStore(path));
    verify(path, 1);
    const audit = new DatabaseSync(path);
    assert.equal(audit.prepare('SELECT id FROM events').get().id, 12);
    audit.exec('DROP TABLE events_v1');
    audit.close();
    openStore(path).close();
    verify(path, 4);
});

test('rejeita versão futura mesmo com identificação Orbit', () => {
    const path = temporaryPath();
    populate(path);
    const db = new DatabaseSync(path);
    db.exec('PRAGMA user_version = 5');
    db.close();
    assert.throws(() => openStore(path));
    verify(path, 5);
});

const secondSchema = readFileSync(new URL('./schema-v2.sql', import.meta.url), 'utf8');

for (const [version, schema] of [[1, originalSchema], [2, secondSchema]]) {
    test(`restaurar v${version} migra somente a cópia de uso e preserva o crédito`, async () => {
        const source = temporaryPath();
        const backup = temporaryPath();
        const restored = temporaryPath();
        populate(source, schema);

        await backupDatabase(source, backup);
        await restoreDatabase(backup, restored);

        verify(source, version);
        verify(backup, version);
        verify(restored, 4);
        const store = openStore(restored);
        try {
            assert.deepEqual(store.complete(command), response);
            const snapshot = store.snapshot(day);
            assert.equal(snapshot.revision, 7);
            assert.equal(snapshot.items[0].occurrenceId, occurrenceId);
            assert.equal(snapshot.items[0].creditDay, day);
            assert.equal(snapshot.totals.completed, 1);
        } finally {
            store.close();
        }
    });
}

test('v2 recebe geração persistente sem perder revisão e crédito', () => {
    const path = temporaryPath();
    populate(path, secondSchema);
    verify(path, 2);
    const store = openStore(path);
    const snapshot = store.snapshot(day);
    store.close();
    assert.ok(snapshot.generation);
    assert.equal(snapshot.revision, 7);
    assert.equal(snapshot.items[0].creditDay, day);
    const reader = openStore(path);
    assert.deepEqual(reader.snapshot(day), snapshot);
    reader.close();
    verify(path, 4);
});

test('migração de v3 populada reverte uma colisão e conserva a geração ao tentar novamente', () => {
    const path = temporaryPath();
    populate(path, secondSchema);
    const db = new DatabaseSync(path);
    db.exec(`
        CREATE TABLE lineage(singleton INTEGER PRIMARY KEY, generation TEXT NOT NULL) STRICT;
        INSERT INTO lineage VALUES (1, 'test-v3');
        PRAGMA user_version = 3;
        CREATE TABLE retired_ids(dummy TEXT);
    `);

    assert.throws(() => openStore(path));
    verify(path, 3);
    assert.equal(db.prepare("SELECT name FROM sqlite_schema WHERE name='habit_profiles'").get(), undefined);
    db.exec('ALTER TABLE retired_ids RENAME TO collision');
    db.close();

    const store = openStore(path);
    const snapshot = store.snapshot(day);
    store.close();
    verify(path, 4);
    assert.equal(snapshot.generation, 'test-v3');
    assert.equal(snapshot.revision, 7);
    assert.equal(snapshot.items[0].creditDay, day);
    const reader = openStore(path);
    assert.deepEqual(reader.snapshot(day), snapshot);
    reader.close();
});
