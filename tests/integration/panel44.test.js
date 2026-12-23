import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createServer } from '../../src/server.js';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';
import { backupDatabase } from '../../src/infrastructure/sqlite/backup.js';

const today = '2028-02-29';
const instant = today + 'T14:00:00Z';
const creation = { id: 'alpha', key: 'create-alpha', today, start: today, title: 'Ahhh' };

async function connect(t, path = join(mkdtempSync(join(tmpdir(), 'orbit44-')), 'test.sqlite')) {
    const store = openStore(path);
    const server = createServer({ store, today: () => today });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const { generation } = store.snapshot(today);
    let closed = false;

    async function close() {
        if (closed) return;
        closed = true;
        await new Promise(resolve => server.close(resolve));
        store.close();
    }
    t.after(close);

    async function get(route = 'days/' + today) {
        const response = await fetch(origin + '/api/' + route);
        assert.equal(response.status, 200, route);
        return response.json();
    }

    async function post(route, input, status = 200, lineage = generation) {
        const response = await fetch(origin + '/api/' + route, {
            method: 'POST',
            headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Orbit-Generation': lineage },
            body: JSON.stringify(input)
        });
        const result = await response.json();
        assert.equal(response.status, status, route + ' ' + (result.code ?? ''));
        return result;
    }

    return { path, close, get, post };
}

function completion(occurrenceId, key = 'complete-alpha') {
    return { key, day: today, instant, occurrenceId };
}

function change(key, expectedRevision) {
    return { id: creation.id, key, today, expectedRevision };
}

test('edição isolada do ícone Unicode persiste sem alterar o plano após reabrir o banco', async t => {
    const app = await connect(t);
    const created = await app.post('habits', creation);
    const before = await app.get();
    const icon = '👩🏽‍💻';

    await app.post('edit', { ...change('icon-only', created.revision), icon });
    await app.close();
    const reopened = await connect(t, app.path);
    const after = await reopened.get();

    assert.equal(after.habits[0].icon, icon);
    assert.equal(after.habits[0].title, creation.title);
    assert.deepEqual(after.totals, before.totals);
});

test('Ahhh exige confirmação, geração e revisão atuais antes da exclusão', async t => {
    const { get, post } = await connect(t);
    const created = await post('habits', creation);
    await post('complete', completion(created.result.occurrenceId));
    const before = await get();

    const request = change('erase', before.revision);
    await post('delete', request, 422);
    const confirmed = { ...request, confirmed: true };
    await post('delete', confirmed, 409, crypto.randomUUID());
    await post('delete', { ...confirmed, expectedRevision: created.revision }, 409);

    assert.deepEqual(await get(), before);
});

test('excluir um homônimo apaga o histórico ativo, preserva a cópia e resiste a reenvios', async t => {
    const { get, post, path } = await connect(t);
    const original = { ...creation, category: 'Categoria sintética exclusiva' };
    const first = await post('habits', original);
    await post('complete', completion(first.result.occurrenceId));
    const other = { ...creation, id: 'beta', key: 'create-beta' };
    const second = await post('habits', other);
    const before = await get();
    const copy = path + '.copy';
    await backupDatabase(path, copy);
    const bytes = readFileSync(copy);

    const request = { ...change('erase', before.revision), confirmed: true };
    const deleted = await post('delete', request);
    assert.deepEqual(await post('delete', request), deleted);
    await post('habits', original, 409);
    await post('habits', { ...creation, key: 'new-key' }, 409);
    assert.deepEqual(await post('habits', other), second);

    const after = await get();
    assert.equal(after.revision, before.revision + 1);
    assert.deepEqual(after.habits.map(habit => habit.id), ['beta']);
    assert.equal(after.totals.planned, 1);
    assert.equal(after.totals.completed, 0);
    assert.equal(after.totals.activity, 0);
    assert.deepEqual(readFileSync(copy), bytes);
    const audit = new DatabaseSync(path, { readOnly: true });
    try {
        assert.deepEqual(audit.prepare('PRAGMA foreign_key_check').all(), []);
        assert.equal(audit.prepare('SELECT count(*) AS n FROM events').get().n, 0);
        const retained = audit.prepare(`
            SELECT count(*) AS n FROM operations WHERE instr(request, ?) OR instr(result, ?)
        `).get(original.category, original.category);
        assert.equal(retained.n, 0);
    } finally {
        audit.close();
    }
});

test('falha ao remover Ahhh desfaz também a remoção dos eventos e operações', async t => {
    const { get, post, path } = await connect(t);
    const created = await post('habits', creation);
    await post('complete', completion(created.result.occurrenceId));
    const before = await get();
    const db = new DatabaseSync(path);
    db.exec(`
        CREATE TRIGGER interrupt BEFORE DELETE ON habits
        BEGIN SELECT RAISE(ABORT, 'synthetic'); END;
    `);
    db.close();

    await post('delete', { ...change('erase', before.revision), confirmed: true }, 500);

    assert.deepEqual(await get(), before);
    assert.deepEqual(await post('habits', creation), created);
});

test('arquivar preserva o crédito de hoje e reativar conserva a identidade', async t => {
    const { get, post } = await connect(t);
    const created = await post('habits', creation);
    const done = await post('complete', completion(created.result.occurrenceId));
    const archived = await post('archive', change('pause', done.revision));
    const paused = await get();
    assert.equal(paused.habits[0].archived, true);
    assert.equal(paused.progress, 1);
    assert.equal((await get('days/2028-03-01')).items.length, 0);

    await post('reactivate', change('resume', archived.revision));
    const active = await get();
    assert.equal(active.habits[0].archived, false);
    assert.equal(active.items[0].occurrenceId, created.result.occurrenceId);
    assert.equal(active.progress, 1);
});

test('mapa distingue 1/4, 1/5, ano anterior desconhecido e futuro em ano bissexto', async t => {
    const { get, post } = await connect(t);
    const first = await post('habits', creation);
    await post('complete', completion(first.result.occurrenceId));
    for (const id of ['b', 'c', 'd']) {
        await post('habits', { ...creation, id, key: id });
    }
    const fourths = await get('years/2028');
    const fifth = await post('habits', { ...creation, id: 'e', key: 'e' });
    const fifths = await get('years/2028');
    const previous = await get('years/2027');

    assert.equal(fourths.days.length, 366);
    assert.equal(fourths.days.find(row => row.day === today).progress, 1 / 4);
    assert.equal(fifths.days.find(row => row.day === today).progress, 1 / 5);
    assert.equal(fifths.revision, fifth.revision);
    assert.equal(fifths.generation, fifth.generation);
    assert.equal(fifths.days.at(-1).status, 'future');
    assert.equal(previous.days.length, 365);
    assert.ok(previous.days.every(row => row.status === 'unknown' && row.progress === null));
});

test('seis frequências sobrevivem a reabertura e uma sessão livre não vira obrigação fixa', async t => {
    const source = await connect(t);
    const rules = [
        { type: 'once' },
        { type: 'daily' },
        { type: 'weekly', weekdays: [1, 3, 5] },
        { type: 'interval', step: 2 },
        { type: 'monthly', missing: 'last' },
        { type: 'goal', quota: 3, firstWeek: 'immediate' }
    ];
    for (const rule of rules) {
        const id = rule.type;
        await source.post('habits', { ...creation, id, key: id, title: id, rule });
    }
    await source.close();

    const { get } = await connect(t, source.path);
    const current = await get();
    const types = current.habits.map(habit => habit.rule.type);
    assert.deepEqual(types.sort(), rules.map(rule => rule.type).sort());
    assert.deepEqual(current.items.map(item => item.habitId).sort(), ['daily', 'interval', 'monthly', 'once']);
    assert.equal(current.goals[0].slots.length, 3);
    assert.ok(current.goals[0].slots.every(slot => slot.date === null));
});

test('Academia permite consultar 2/3, escolher extra e reabrir sem destruir crédito', async t => {
    const { post, get } = await connect(t);
    const rule = { type: 'goal', quota: 3, firstWeek: 'immediate', dailyLimit: 3 };
    await post('habits', { ...creation, title: 'Academia', rule });
    const session = { id: creation.id, day: today, instant, action: { kind: 'select' } };
    const first = await post('perform', { ...session, key: 'one' });
    await post('perform', { ...session, key: 'two' });
    const partial = await get();
    const slots = partial.goals[0].slots;
    assert.equal(slots.length, 3);
    assert.equal(slots.filter(slot => slot.isCompleted).length, 2);
    assert.equal(partial.habits[0].history.length, 2);

    await post('perform', { ...session, key: 'three' });
    const choice = await post('perform', { ...session, key: 'four' }, 409);
    assert.equal(choice.extra, true);
    await post('perform', { ...session, key: 'extra', action: { kind: 'extra' } });
    await post('reopen', completion(first.result.occurrenceId, 'open'));

    const reopened = await get();
    assert.equal(reopened.status, 'golden');
    assert.equal(reopened.totals.completed, 3);
    assert.equal(reopened.totals.bonus, 1);
    const pending = reopened.items.find(item => item.occurrenceId === first.result.occurrenceId);
    assert.equal(pending.isCompleted, false);
    assert.equal(pending.creditDay, today);
});

test('editar perfil e vigência mantém crédito na identidade original', async t => {
    const { get, post } = await connect(t);
    const created = await post('habits', creation);
    const done = await post('complete', completion(created.result.occurrenceId));
    const profile = { title: 'Leitura', category: 'Estudo', color: '#432181', time: '15:00' };

    await post('edit', {
        ...change('edit', done.revision), ...profile,
        start: '2028-03-01', rule: { type: 'weekly', weekdays: [3] }
    });

    const edited = await get();
    assert.equal(edited.items[0].occurrenceId, created.result.occurrenceId);
    assert.equal(edited.items[0].creditDay, today);
    assert.equal(edited.progress, 1);
    for (const [field, value] of Object.entries(profile)) {
        assert.equal(edited.habits[0][field], value);
    }
    const wednesday = await get('days/2028-03-01');
    const thursday = await get('days/2028-03-02');
    assert.equal(wednesday.items.length, 1);
    assert.equal(wednesday.items[0].habitId, creation.id);
    assert.equal(wednesday.items[0].creditDay, null);
    assert.notEqual(wednesday.items[0].occurrenceId, created.result.occurrenceId);
    assert.equal(thursday.items.length, 0);
});

test('trocar a regra para meta cria a obrigação da reserva futura com a identidade da vaga', async t => {
    const { get, post } = await connect(t);
    const created = await post('habits', creation);
    const date = '2028-03-10';
    const rule = {
        type: 'goal',
        firstWeek: 'immediate',
        quota: 2,
        reservations: [{ date, position: 2 }]
    };
    await post('edit', { ...change('plan', created.revision), start: '2028-03-01', rule });

    const friday = await get('days/' + date);
    const slot = friday.goals[0].slots.find(row => row.position === 2);
    assert.equal(slot.date, date);
    assert.equal(friday.totals.planned, 1);
    assert.equal(friday.items[0].occurrenceId, slot.id);
    assert.equal(friday.items[0].kind, 'slot');
});
