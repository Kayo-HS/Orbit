import { generateOccurrences } from '../../src/domain/recurrence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';

const today = '2028-03-01';
const start = '2028-02-28';
const leap = '2028-02-29';
const current = { key: 'a', id: 'a', title: 'Ler', start: today, today };
const prior = { key: 'b', id: 'b', title: 'Andar', start, today, retroactive: true, confirmed: true };
const totals = (planned, completed = 0) => ({
    coverage: 'known', planned, completed, activity: completed, bonus: 0
});

function connect(t, path = ':memory:') {
    const store = openStore(path);
    t.after(() => store.close());
    return store;
}

test('D — início padrão hoje e retroatividade depende de confirmação explícita', t => {
    const store = connect(t);
    assert.throws(() => store.createHabit({ ...prior, confirmed: false }));
    assert.throws(() => store.createHabit({ ...prior, retroactive: false }));
    assert.deepEqual(store.dayTotals(start), { coverage: 'unknown' });
    const { start: omitted, ...request } = current;
    const result = store.createHabit(request);
    assert.equal(store.read(result.occurrenceId).plannedDay, today);
});

for (const retroFirst of [true, false]) {
    test('D — cobertura diária, crédito e reenvio com retroativo ' + (retroFirst ? 'antes' : 'depois'), t => {
        const store = connect(t);
        if (retroFirst) store.createHabit(prior);
        const created = store.createHabit(current);
        store.complete({ ...created, key: 'done', day: today, instant: today + 'T12:00:00.000Z' });
        const saved = store.read(created.occurrenceId);
        const result = store.createHabit(prior);
        assert.deepEqual(store.createHabit({ ...prior }), result);
        assert.deepEqual(store.dayTotals(start), totals(1));
        assert.deepEqual(store.dayTotals(leap), totals(1));
        assert.deepEqual(store.dayTotals(today), totals(2, 1));
        assert.deepEqual(store.read(created.occurrenceId), saved);
        assert.deepEqual(store.dayTotals('2028-03-02'), { coverage: 'unknown' });
    });
}

test('D — falha durante recomposição reverte tudo e libera a mesma chave', t => {
    const path = join(mkdtempSync(join(tmpdir(), 'orbit-d-')), 'test.sqlite');
    const store = connect(t, path);
    store.createHabit(current);
    const audit = new DatabaseSync(path);
    t.after(() => audit.close());
    audit.exec(`CREATE TRIGGER stop BEFORE INSERT ON occurrences
        WHEN NEW.habit_id = 'b' AND NEW.planned_day = '2028-02-29'
        BEGIN SELECT RAISE(ABORT, 'interrupção'); END`);
    assert.throws(() => store.createHabit(prior), /interrupção/);
    assert.deepEqual(store.dayTotals(start), { coverage: 'unknown' });
    assert.deepEqual(store.dayTotals(leap), { coverage: 'unknown' });
    assert.deepEqual(store.dayTotals(today), totals(1));
    assert.equal(audit.prepare('SELECT count(*) AS n FROM operations').get().n, 1);
    audit.exec('DROP TRIGGER stop');
    store.createHabit(prior);
    assert.deepEqual(store.dayTotals(today), totals(2));
});

test('D — início antigo sem opção explícita preserva o passado', t => {
    const store = connect(t);
    const request = { ...current, start };
    const result = store.createHabit(request);
    assert.equal(store.read(result.occurrenceId).plannedDay, today);
    assert.deepEqual(store.dayTotals(start), { coverage: 'unknown' });
    assert.throws(() => store.createHabit({ ...request, retroactive: true, confirmed: true }), /conflito/i);
});

test('D — inclusão anterior invalida cobertura futura incompleta nas duas ordens', t => {
    const tomorrow = '2028-03-02';
    const future = { ...current, id: 'f', key: 'future', start: tomorrow };
    for (const order of [[current, future], [future, current]]) {
        const store = connect(t);
        for (const request of order) store.createHabit(request);
        assert.deepEqual(store.dayTotals(tomorrow), { coverage: 'unknown' });
    }
});

test('reconectar preserva o intervalo recomposto e o crédito anterior', t => {
    const path = join(mkdtempSync(join(tmpdir(), 'orbit-history-')), 'history.sqlite');
    const before = '2028-02-27';
    const writer = openStore(path);
    const rule = { id: prior.id, start, type: 'daily', version: 1 };
    const { occurrences } = generateOccurrences(rule, { start, end: '2028-03-02' });
    let original;
    let saved;
    let result;
    try {
        original = writer.createHabit({ ...current, start: before, today: before });
        writer.complete({ ...original, key: 'done', day: before, instant: before + 'T12:00:00Z' });
        saved = writer.read(original.occurrenceId);
        result = writer.createHabit(prior);
    } finally {
        writer.close();
    }

    const reader = connect(t, path);
    assert.equal(occurrences.length, 3);
    assert.equal(result.occurrenceId, occurrences[0].id);
    for (const { id, date } of occurrences) {
        assert.equal(reader.read(id).plannedDay, date);
        assert.deepEqual(reader.dayTotals(date), totals(2));
    }
    assert.deepEqual(reader.read(original.occurrenceId), saved);
    assert.deepEqual(reader.dayTotals(before), totals(1, 1));
    assert.deepEqual(reader.createHabit(prior), result);
    assert.throws(() => reader.createHabit({ ...prior, today: '2028-03-02' }), /conflito/i);
});

test('a data civil é obrigatória e o início solicitado distingue pedidos com a mesma vigência', t => {
    const store = connect(t);
    assert.throws(() => store.createHabit({ ...current, today: undefined }), TypeError);
    assert.throws(() => store.createHabit({ ...prior, confirmed: 'true' }), TypeError);
    store.createHabit({ ...current, start });
    assert.throws(() => store.createHabit(current), /conflito/i);
});

test('pedido antigo sem today só admite repetição na data inicial original', t => {
    const path = join(mkdtempSync(join(tmpdir(), 'orbit-old-')), 'old.sqlite');
    const store = connect(t, path);
    const created = store.createHabit(current);
    const audit = new DatabaseSync(path);
    t.after(() => audit.close());
    const legacy = { type: 'create', id: current.id, title: current.title, start: today };
    audit.prepare('UPDATE operations SET request = ?').run(JSON.stringify(legacy));

    assert.deepEqual(store.createHabit(current), created);
    assert.throws(() => store.createHabit({ ...current, today: leap }), /conflito/i);
    assert.throws(() => store.createHabit({ ...current, start }), /conflito/i);
});

test('regra com mudanças fora do modelo diário simples impede recomposição parcial', t => {
    const path = join(mkdtempSync(join(tmpdir(), 'orbit-version-')), 'version.sqlite');
    const store = connect(t, path);
    store.createHabit(current);
    const audit = new DatabaseSync(path);
    t.after(() => audit.close());
    audit.exec("UPDATE versions SET rule = json_set(rule, '$.changes', json('[]'))");

    assert.throws(() => store.createHabit(prior), /versão diária/i);
    assert.deepEqual(store.dayTotals(start), { coverage: 'unknown' });
    assert.deepEqual(store.dayTotals(today), totals(1));
});
