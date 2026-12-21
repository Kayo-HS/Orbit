import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';
import { calculateDailyProgress } from '../../src/domain/dailyProgress.js';
import { generateOccurrences } from '../../src/domain/recurrence.js';

const monday = '2028-02-28';
const day = '2028-03-01';
const friday = '2028-03-03';
const nextWeek = '2028-03-06';
const goal = {
    key: 'goal', id: 'run', title: 'Correr', start: monday, quota: 3,
    reservations: [{ date: monday, position: 1 }, { date: friday, position: 2 }]
};
const full = { ...goal, quota: 2 };
const action = { kind: 'extra' };

function temporaryPath() {
    return join(mkdtempSync(join(tmpdir(), 'orbit-week-')), 'fiction.sqlite');
}

function command(key, date = day) {
    return { key, day: date, instant: date + 'T12:00:00.000Z' };
}

function connect(t, path = ':memory:') {
    const store = openStore(path);
    t.after(() => store.close());
    return store;
}

function fourCredits(store) {
    const ids = [];
    for (const id of ['a', 'b', 'c', 'd']) {
        const created = store.createHabit({ key: id, id, title: id, today: day });
        store.complete({ ...created, ...command('done-' + id) });
        ids.push(created.occurrenceId);
    }
    return ids;
}

function progress(store) {
    return calculateDailyProgress({ ...store.dayTotals(day), isFuture: false });
}

test('quarta 4/4 vira 5/5 pela vaga livre e reprocessar preserva as três identidades', t => {
    const store = connect(t);
    fourCredits(store);
    const rule = { ...goal, type: 'goal', version: 1 };
    const expected = generateOccurrences(rule, { start: monday, end: nextWeek }).slots;
    const { slots } = store.createGoal(goal);
    assert.deepEqual(slots, expected);
    assert.deepEqual(store.dayTotals(day), {
        coverage: 'known', planned: 4, completed: 4, bonus: 0, activity: 4
    });
    const free = slots.find(slot => slot.date === null);
    const result = store.perform({ ...command('free'), id: goal.id });
    assert.equal(result.occurrenceId, free.id);
    assert.deepEqual(store.dayTotals(day), {
        coverage: 'known', planned: 5, completed: 5, bonus: 0, activity: 5
    });
    store.reopen({ ...command('open'), occurrenceId: free.id });
    store.complete({ ...command('again'), occurrenceId: free.id });
    for (const date of [monday, friday]) {
        const reserved = store.perform({ ...command(date, date), id: goal.id });
        assert.equal(reserved.occurrenceId, slots.find(slot => slot.date === date).id);
    }
    assert.deepEqual(store.createGoal(goal).slots, expected);
    assert.deepEqual(store.week(goal.id, day), expected.map(slot => ({ ...slot, date: slot.date ?? day })));
    assert.equal(store.dayTotals(day).activity, 6);
    assert.equal(store.dayTotals(day).completed, 5);
});

test('cota parcial ajustável não reduz a semana seguinte', t => {
    const store = connect(t);
    store.createGoal({
        ...goal, start: friday, reservations: [], firstWeek: 'immediate', initialQuota: 2, dailyLimit: 1
    });
    assert.equal(store.week(goal.id, friday).length, 2);
    const slots = store.week(goal.id, nextWeek);
    assert.equal(slots.length, 3);
    assert.ok(slots.every(slot => slot.week === nextWeek));
    const result = store.perform({ ...command('next', nextWeek), id: goal.id });
    assert.ok(slots.some(slot => slot.id === result.occurrenceId));
});

test('ADR-012 recompõe somente rotinas diárias na presença de meta', t => {
    const store = connect(t);
    const { slots } = store.createGoal(goal);
    store.createHabit({
        key: 'past', id: 'read', title: 'Ler', today: day, start: monday, retroactive: true, confirmed: true
    });
    assert.equal(store.dayTotals(monday).planned, 2);
    assert.equal(store.dayTotals(day).planned, 1);
    assert.deepEqual(store.week(goal.id, day), slots);
});

test('conclusão direta não atribui vaga livre nem antecipa uma reserva futura', t => {
    const store = connect(t);
    const { slots } = store.createGoal(goal);
    for (const slot of slots.filter(slot => !slot.date || slot.date > day)) {
        assert.throws(() => store.complete({ ...command('direct'), occurrenceId: slot.id }), RangeError);
        assert.deepEqual(store.read(slot.id).events, []);
    }
    assert.deepEqual(store.week(goal.id, day), slots);
});

test('reserva futura não comprova cobertura da diária ausente após reconexão', t => {
    const path = temporaryPath();
    const writer = openStore(path);
    try {
        writer.createHabit({ key: 'daily', id: 'read', title: 'Ler', today: monday });
        writer.createGoal(goal);
    } finally {
        writer.close();
    }
    const store = connect(t, path);
    assert.deepEqual(store.dayTotals(friday), { coverage: 'unknown' });
    store.perform({ ...command('run', friday), id: goal.id });
    assert.deepEqual(store.dayTotals(friday), { coverage: 'unknown', activity: 1 });
});

test('sem vaga livre, cancelar conserva tudo e antecipar sexta move apenas a reserva escolhida', t => {
    const path = temporaryPath();
    const store = connect(t, path);
    const audit = new DatabaseSync(path, { readOnly: true });
    t.after(() => audit.close());
    const revision = () => audit.prepare('SELECT max(revision) AS revision FROM operations').get().revision;
    const { slots } = store.createGoal(full);
    const before = revision();
    const future = slots.find(slot => slot.date === friday);
    const request = { ...command('choose'), id: goal.id };
    const choice = store.perform(request);
    assert.equal(choice.kind, 'choice');
    assert.deepEqual(choice.advance, [future.id]);
    assert.equal(revision(), before);
    store.perform({ ...request, key: 'cancel', action: { kind: 'cancel' } });
    assert.equal(revision(), before);
    assert.deepEqual(store.week(goal.id, day), slots);
    const result = store.perform({ ...request, key: 'advance', action: { kind: 'advance', id: future.id } });
    assert.equal(result.occurrenceId, future.id);
    assert.equal(store.read(future.id).plannedDay, day);
    assert.ok(store.week(goal.id, friday).every(slot => slot.date !== friday));
    assert.equal(store.dayTotals(day).completed, 1);
});

test('reabrir sexta não autoriza deslocar retroativamente seu crédito para quarta', t => {
    const store = connect(t);
    store.createGoal(full);
    const { occurrenceId } = store.perform({ ...command('done', friday), id: goal.id });
    store.reopen({ ...command('open', friday), occurrenceId });

    assert.throws(() => store.perform({
        ...command('move'), id: goal.id, action: { kind: 'advance', id: occurrenceId }
    }));
    assert.equal(store.read(occurrenceId).plannedDay, friday);
    assert.equal(store.read(occurrenceId).creditDay, friday);
    assert.equal(store.dayTotals(friday).completed, 1);
});

test('extra sem plano preserva reservas e produz descanso ativo sem percentual', t => {
    const store = connect(t);
    const { slots } = store.createGoal(full);
    store.perform({ ...command('extra'), id: goal.id, action });
    assert.deepEqual(store.week(goal.id, day), slots);
    assert.deepEqual(progress(store), { status: 'active_rest', progress: null });
    assert.equal(store.dayTotals(day).bonus, 1);
});

test('corrigir a primeira conclusão preserva crédito da segunda e rejeita alvo alheio ou reabertura', t => {
    const store = connect(t);
    const [occurrenceId, other] = fourCredits(store);
    store.reopen({ ...command('open'), occurrenceId });
    store.complete({ ...command('again'), occurrenceId });
    store.correct({ ...command('fix'), occurrenceId, targetSequence: 1 });
    assert.equal(store.read(occurrenceId).creditDay, day);
    assert.equal(store.read(occurrenceId).isCompleted, true);
    assert.equal(store.dayTotals(day).activity, 4);
    assert.throws(() => store.correct({ ...command('cross'), occurrenceId: other, targetSequence: 3 }));
    assert.throws(() => store.correct({ ...command('bad'), occurrenceId, targetSequence: 2 }));
    store.correct({ ...command('last'), occurrenceId, targetSequence: 3 });
    assert.equal(store.read(occurrenceId).creditDay, null);
    assert.equal(store.dayTotals(day).completed, 3);
    assert.equal(store.dayTotals(day).activity, 3);
});

test('B1 e M6–M8 preservam dourado após falha e permitem uma única correção da extra', t => {
    const path = temporaryPath();
    const store = openStore(path);
    const [occurrenceId] = fourCredits(store);
    store.createGoal(full);
    const extra = store.perform({ ...command('extra'), id: goal.id, action });
    store.reopen({ ...command('open'), occurrenceId });
    store.complete({ ...command('again'), occurrenceId });
    const fix = { ...command('fix'), occurrenceId: extra.occurrenceId, targetSequence: 1 };
    const audit = new DatabaseSync(path);
    t.after(() => audit.close());
    const revision = () => audit.prepare('SELECT max(revision) AS revision FROM operations').get().revision;
    const before = revision();
    assert.equal(progress(store).status, 'golden');
    audit.exec(`
        CREATE TRIGGER interrupt AFTER INSERT ON events WHEN NEW.type = 'correct'
        BEGIN SELECT RAISE(ABORT, 'interrupção'); END
    `);
    try {
        assert.throws(() => store.correct(fix), /interrupção/);
    } finally {
        store.close();
    }

    const reader = connect(t, path);
    assert.equal(revision(), before);
    assert.equal(progress(reader).status, 'golden');
    assert.deepEqual(reader.dayTotals(day), {
        coverage: 'known', planned: 4, completed: 4, activity: 6, bonus: 1
    });
    assert.equal(reader.read(extra.occurrenceId).events.length, 1);
    audit.exec('DROP TRIGGER interrupt');
    const result = reader.correct(fix);
    assert.deepEqual(reader.correct(fix), result);
    assert.throws(() => reader.correct({ ...fix, key: 'duplicate' }));
    assert.throws(() => reader.correct({ ...fix, occurrenceId }), /conflito/i);
    assert.equal(revision(), before + 1);
    assert.equal(reader.read(extra.occurrenceId).creditDay, null);
    assert.equal(reader.read(extra.occurrenceId).events.length, 2);
    assert.deepEqual(reader.dayTotals(day), {
        coverage: 'known', planned: 4, completed: 4, activity: 5, bonus: 0
    });
    assert.deepEqual(progress(reader), { status: 'complete', progress: 1 });
});

async function performInProcess(path, request) {
    const repository = new URL('../../src/infrastructure/sqlite/repository.js', import.meta.url);
    const worker = `
        import { openStore } from '${repository}';
        const store = openStore(process.argv[1]);
        try {
            console.log(JSON.stringify(store.perform(JSON.parse(process.argv[2]))));
        } finally {
            store.close();
        }
    `;
    const { stdout } = await promisify(execFile)(process.execPath, [
        '--input-type=module', '-e', worker, path, JSON.stringify(request)
    ]);
    return JSON.parse(stdout);
}

for (const repeat of [false, true]) {
    test('última vaga disputada por processos com chaves ' + (repeat ? 'iguais' : 'distintas'), async t => {
        const path = temporaryPath();
        const store = connect(t, path);
        const { slots } = store.createGoal({ ...goal, quota: 1, reservations: [] });
        const request = { ...command('race'), id: goal.id };

        const results = await Promise.all([
            performInProcess(path, request),
            performInProcess(path, { ...request, key: repeat ? request.key : 'other' })
        ]);

        if (repeat) {
            assert.deepEqual(results[0], results[1]);
            assert.throws(() => store.perform({ ...request, action }), /conflito/i);
        } else {
            assert.equal(results.filter(result => result.kind === 'choice').length, 1);
        }
        assert.equal(results.filter(result => result.occurrenceId === slots[0].id).length, repeat ? 2 : 1);
        assert.equal(store.read(slots[0].id).events.length, 1);
        assert.equal(store.dayTotals(day).activity, 1);
    });
}
