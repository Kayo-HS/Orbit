import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';

const moduleUrl = new URL('../../src/infrastructure/sqlite/repository.js', import.meta.url);
const runNode = promisify(execFile);
const start = '2028-02-29';
const habit = { key: 'create-1', id: 'reading', title: 'Ler', start, today: start };
const occurrenceId = JSON.stringify(['reading', 1, 'reading', start]);
const completion = {
    key: 'finish-1',
    occurrenceId,
    day: start,
    instant: '2028-03-01T01:30:00.000Z'
};

function temporaryPath() {
    return join(mkdtempSync(join(tmpdir(), 'orbit-042-')), 'fiction.sqlite');
}

function connect(t, path = ':memory:') {
    const store = openStore(path);
    t.after(() => store.close());
    return store;
}

test('reinício em outro processo preserva identidade, dia civil e instante UTC', async t => {
    const path = temporaryPath();
    const writer = `
        import { openStore } from '${moduleUrl}';
        const store = openStore(process.argv[1]);
        try {
            store.createHabit(JSON.parse(process.argv[2]));
            store.complete(JSON.parse(process.argv[3]));
        } finally {
            store.close();
        }
    `;

    await runNode(process.execPath, [
        '--input-type=module', '-e', writer, path, JSON.stringify(habit), JSON.stringify(completion)
    ]);
    const reader = connect(t, path);
    const result = reader.read(occurrenceId);

    assert.deepStrictEqual(result, {
        habitId: habit.id, title: 'Ler', version: 1, occurrenceId, plannedDay: start,
        creditDay: start, isCompleted: true,
        events: [{ sequence: 1, type: 'complete', day: start, instant: completion.instant }]
    });
});

test('reenvio devolve a resposta salva e conteúdo divergente conflita', t => {
    const store = connect(t);
    const created = store.createHabit(habit);
    const result = store.complete(completion);

    assert.deepStrictEqual(store.complete({ ...completion }), result);
    assert.deepStrictEqual(store.createHabit({ ...habit }), created);
    assert.throws(() => store.complete({ ...completion, day: '2028-03-01' }), /conflito/i);
    assert.throws(() => store.createHabit({ ...habit, title: 'Outra' }), /conflito/i);
    assert.throws(() => store.complete({ ...completion, key: habit.key }), /conflito/i);
    assert.equal(store.read(occurrenceId).events.length, 1);
});

test('falha depois de gravar a operação desfaz a chave e permite tentar novamente', t => {
    const path = temporaryPath();
    const store = connect(t, path);
    store.createHabit(habit);
    const audit = new DatabaseSync(path);
    t.after(() => audit.close());
    audit.exec(`
        CREATE TRIGGER fail_once BEFORE INSERT ON events
        WHEN EXISTS (SELECT 1 FROM operations WHERE revision = NEW.revision)
             AND NOT EXISTS (SELECT 1 FROM habits WHERE id = 'retry')
        BEGIN
            SELECT RAISE(ABORT, 'falha entre operação e evento');
        END
    `);

    assert.throws(() => store.complete(completion), /falha entre operação e evento/);
    assert.equal(audit.prepare('SELECT count(*) AS n FROM operations').get().n, 1);
    assert.deepStrictEqual(store.read(occurrenceId).events, []);

    store.createHabit({ ...habit, key: 'unlock', id: 'retry' });
    store.complete(completion);
    assert.equal(store.read(occurrenceId).events.length, 1);
});

test('reabrir mantém crédito e reconcluir soma uma atividade sem duplicar o crédito', t => {
    const store = connect(t);
    store.createHabit(habit);
    const first = store.complete(completion);
    const next = { ...completion, key: 'finish-2', instant: '2028-03-01T01:50:00.000Z' };
    const reopen = { ...completion, key: 'reopen', instant: '2028-03-01T01:40:00.000Z' };

    assert.throws(() => store.complete(next), /já concluída/i);
    store.reopen(reopen);
    const pending = store.read(occurrenceId);
    assert.equal(pending.isCompleted, false);
    assert.equal(pending.creditDay, start);
    assert.deepStrictEqual(store.complete(completion), first);
    assert.equal(store.read(occurrenceId).isCompleted, false);

    store.complete(next);
    store.reopen(reopen);
    const current = store.read(occurrenceId);
    assert.equal(current.isCompleted, true);
    assert.equal(current.creditDay, start);
    assert.deepStrictEqual(store.dayTotals(start), {
        coverage: 'known', planned: 1, completed: 1, activity: 2, bonus: 0
    });
    assert.deepStrictEqual(current.events.map(e => e.type), ['complete', 'reopen', 'complete']);
    assert.deepStrictEqual(current.events.map(e => e.sequence), [1, 2, 3]);
});

test('B2 — atraso movimenta janeiro, registro tardio credita dezembro', t => {
    const store = connect(t);
    const december = '2027-12-31';
    const january = '2028-01-02';
    const original = store.createHabit({ ...habit, start: december, today: december });
    const second = store.createHabit({ ...habit, key: 'create-2', id: 'walk', start: december, today: december });
    const instant = '2028-01-02T14:00:00.000Z';

    store.complete({ key: 'late', ...original, day: january, instant });
    store.complete({ key: 'retro', ...second, day: december, instant });

    assert.equal(store.read(original.occurrenceId).creditDay, null);
    assert.equal(store.read(second.occurrenceId).creditDay, december);
    assert.deepStrictEqual(store.dayTotals(december), {
        coverage: 'known', planned: 2, completed: 1, bonus: 0, activity: 1
    });
    assert.deepStrictEqual(store.dayTotals(january), { coverage: 'unknown', activity: 1 });
    assert.deepStrictEqual(store.dayTotals('2027-12-30'), { coverage: 'unknown' });
});

test('rejeita datas impossíveis, instante sem UTC e identificadores em branco antes de gravar', t => {
    const store = connect(t);
    assert.throws(() => store.createHabit({ ...habit, title: '  ' }), RangeError);
    assert.throws(() => store.createHabit({ ...habit, start: '2027-02-29' }), RangeError);
    store.createHabit(habit);

    for (const fields of [
        { day: '2028-02-30' }, { day: '2028-2-29' }, { key: ' ' },
        { instant: '2028-03-01T01:30:00' }, { instant: '2028-02-31T01:30:00.000Z' }
    ]) {
        assert.throws(() => store.complete({ ...completion, ...fields }), RangeError);
    }
    assert.throws(() => store.complete({ ...completion, day: 1 }), TypeError);
    assert.throws(() => store.reopen(completion), /pendente/i);
    assert.throws(() => store.complete({ ...completion, occurrenceId: 'missing' }), /inexistente/i);
    assert.deepStrictEqual(store.read(occurrenceId).events, []);
    store.complete(completion);
    assert.equal(store.read(occurrenceId).creditDay, start);
});

test('não aplica o esquema inicial sobre outra base ou versão futura', () => {
    for (const setup of ['CREATE TABLE foreign_data (id INTEGER)', 'PRAGMA user_version = 2']) {
        const path = temporaryPath();
        const original = new DatabaseSync(path);
        original.exec(setup);
        original.close();

        assert.throws(() => openStore(path), /incompatível/);
        const audit = new DatabaseSync(path, { readOnly: true });
        try {
            assert.equal(audit.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE name = 'habits'").get().n, 0);
        } finally {
            audit.close();
        }
    }
});

test('uma inclusão isolada não comprova a cobertura de rotinas anteriores', t => {
    const store = connect(t);
    store.createHabit(habit);
    const nextDay = '2028-03-01';
    store.createHabit({ ...habit, id: 'walk', key: 'create-2', start: nextDay, today: nextDay });

    assert.deepStrictEqual(store.dayTotals(nextDay), { coverage: 'unknown' });
    assert.equal(store.dayTotals(start).planned, 1);
});

function completeInProcess(path, command) {
    const worker = `
        import assert from 'node:assert/strict';
        import { openStore } from '${moduleUrl}';
        const store = openStore(process.argv[1]);
        try {
            const request = JSON.parse(process.argv[2]);
            const result = store.complete(request);
            assert.deepStrictEqual(result, { occurrenceId: request.occurrenceId, sequence: 1 });
        } finally {
            store.close();
        }
    `;
    return runNode(process.execPath, [
        '--input-type=module', '-e', worker, path, JSON.stringify(command)
    ]);
}

test('uma chave repetida em processos distintos recupera o mesmo resultado', async t => {
    const path = temporaryPath();
    const store = connect(t, path);
    store.createHabit(habit);

    await Promise.all([completeInProcess(path, completion), completeInProcess(path, completion)]);

    assert.equal(store.read(occurrenceId).events.length, 1);
});

test('duas chaves concorrentes não concedem duas conclusões sem reabrir', async t => {
    const path = temporaryPath();
    const store = connect(t, path);
    store.createHabit(habit);

    const results = await Promise.allSettled([
        completeInProcess(path, completion),
        completeInProcess(path, { ...completion, key: 'other-key' })
    ]);

    const rejected = results.filter(item => item.status === 'rejected');
    assert.equal(rejected.length, 1);
    assert.match(rejected[0].reason.message, /já concluída/);
    assert.equal(store.read(occurrenceId).events.length, 1);
});
