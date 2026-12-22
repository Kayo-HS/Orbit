import assert from 'node:assert/strict';
import test from 'node:test';
import { openStore } from '../src/infrastructure/sqlite/repository.js';

const today = '2028-02-29';
const tomorrow = '2028-03-01';
const id = 'training';
const reservation = { date: tomorrow, position: 1 };
const rule = { type: 'goal', firstWeek: 'immediate', quota: 1, reservations: [reservation] };
const input = { id, today, key: 'create', title: 'Academia' };

test('editar para meta semanal inclui a reserva no plano e nos totais anuais', t => {
    const store = openStore(':memory:');
    t.after(() => store.close());
    store.createHabit(input);

    store.edit({ id, today, key: 'edit', expectedRevision: 1, start: tomorrow, rule });

    const next = store.snapshot(tomorrow, tomorrow);
    assert.equal(next.items[0].occurrenceId, next.goals[0].slots[0].id);
    assert.equal(store.range(tomorrow, '2028-03-02', tomorrow).days[0].totals.planned, 1);
});

test('uma reserva em pausa não pode ser concluída por uma aba antiga', t => {
    const store = openStore(':memory:');
    t.after(() => store.close());
    store.createHabit({ ...input, rule });
    const { occurrenceId } = store.snapshot(tomorrow, tomorrow).items[0];

    store.archive({ id, today, key: 'pause', expectedRevision: 1 });
    const stale = { occurrenceId, key: 'late', day: tomorrow, instant: tomorrow + 'T10:00:00Z' };

    assert.throws(() => store.complete(stale), { code: 'state_conflict' });
    assert.equal(store.snapshot(tomorrow, tomorrow).items.length, 0);
    assert.equal(store.snapshot(today, today).goals[0].slots[0].date, null);
});

test('a exclusão pode ser reenviada sem reutilizar a chave para recriar o hábito', t => {
    const store = openStore(':memory:');
    t.after(() => store.close());
    const { generation } = store.snapshot(today);
    store.createHabit(input);
    const deletion = { id, today, key: 'erase', expectedRevision: 1, confirmed: true };

    const response = store.mutate('delete', deletion, generation);
    const replay = store.mutate('delete', deletion, generation);

    assert.deepEqual(replay, response);
    assert.equal(replay.revision, 2);
    assert.throws(() => store.createHabit(input), { code: 'key_conflict' });
    assert.throws(() => store.createHabit({ ...input, key: 'erase' }), { code: 'key_conflict' });
    assert.equal(store.snapshot(today).habits.length, 0);
});
