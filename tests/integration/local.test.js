import test from 'node:test';
import { get } from 'node:http';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../../src/infrastructure/sqlite/repository.js';

const day = '2028-03-01';
const habit = { key: 'one', id: 'read', title: 'Ler', today: day };
const instant = day + 'T15:00:00Z';

function temporary() {
    return mkdtempSync(join(tmpdir(), 'orbit-api-'));
}

test('reenvio preserva a revisão da escrita mesmo após concluir', t => {
    const store = openStore(':memory:');
    t.after(() => store.close());
    const { generation } = store.snapshot(day);
    assert.ok(generation);
    const saved = store.mutate('createHabit', habit, generation);
    store.mutate('complete', { key: 'two', ...saved.result, day, instant }, generation);
    assert.deepEqual(store.mutate('createHabit', habit, generation), saved);
    assert.equal(store.snapshot(day).revision, saved.revision + 1);
});

test('restaurar mantém a revisão e troca somente a geração da cópia', async () => {
    const { backupDatabase, restoreDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
    const dir = temporary();
    const source = join(dir, 'source.sqlite');
    const copy = join(dir, 'copy.sqlite');
    const target = join(dir, 'target.sqlite');
    const store = openStore(source);
    const result = store.createHabit(habit);
    store.complete({ ...result, key: 'done', day, instant });
    const before = store.snapshot(day);
    store.close();
    await backupDatabase(source, copy);
    await restoreDatabase(copy, target);
    for (const path of [source, copy, target]) {
        const reader = openStore(path);
        const after = reader.snapshot(day);
        reader.close();
        assert.equal(before.generation === after.generation, path !== target);
        assert.deepEqual(after, { ...before, generation: after.generation });
    }
});

async function listen(t, path = ':memory:') {
    const { createServer } = await import('../../src/server.js');
    const store = openStore(path);
    const server = createServer({ store, today: () => day });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => {
        server.close();
        store.close();
    });
    return 'http://127.0.0.1:' + server.address().port;
}

test('dia desconhecido não recebe percentual', async t => {
    const url = await listen(t);
    const response = await fetch(url + '/api/days/' + day);
    const data = await response.json();
    assert.equal(data.status, 'unknown');
    assert.equal(data.progress, null);
});

async function post(url, route, generation, body, headers = {}) {
    const response = await fetch(url + '/api/' + route, {
        method: 'POST',
        headers: {
            Origin: url,
            'Content-Type': 'application/json',
            ...(generation ? { 'X-Orbit-Generation': generation } : {}),
            ...headers
        },
        body: typeof body === 'string' ? body : JSON.stringify(body)
    });
    return { status: response.status, ...await response.json() };
}

async function read(url, date = day) {
    const response = await fetch(url + '/api/days/' + date);
    assert.equal(response.status, 200);
    return response.json();
}

test('HTTP rejeita origem, mídia, tamanho, geração e dados inválidos sem consumir revisão', async t => {
    const url = await listen(t);
    const before = await read(url);
    const { generation } = before;
    for (const Origin of ['null', 'https://example.org']) {
        assert.equal((await post(url, 'habits', generation, habit, { Origin })).status, 403);
    }
    assert.equal((await post(url, 'habits', generation, habit, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await post(url, 'habits', generation, '{')).status, 400);
    assert.equal((await post(url, 'habits', generation, ' '.repeat(16385))).status, 413);
    assert.equal((await post(url, 'habits', null, habit)).status, 428);
    const stale = await post(url, 'habits', crypto.randomUUID(), habit);
    assert.equal(stale.status, 409);
    assert.equal(stale.code, 'generation_conflict');
    for (const fields of [{ title: 1 }, { today: '2028-02-30' }, { unexpected: true }]) {
        const invalid = await post(url, 'habits', generation, { ...habit, ...fields });
        assert.equal(invalid.status, 422);
        assert.ok(invalid.field);
    }
    assert.deepEqual(await read(url), before);
    for (const path of ['/src/server.js', '/package.json', '/api/restore', '/api/habits']) {
        assert.ok((await fetch(url + path)).status >= 400);
    }
});

test('HTTP conserva a primeira revisão, o crédito reaberto e as sequências corrigíveis', async t => {
    const url = await listen(t);
    const { generation } = await read(url);
    const created = await post(url, 'habits', generation, habit);
    assert.equal(created.status, 200);
    const request = { ...created.result, key: 'done', day, instant };
    await post(url, 'complete', generation, request);
    const reopened = await post(url, 'reopen', generation, { ...request, key: 'open' });
    assert.equal(reopened.status, 200);
    const repeated = await post(url, 'complete', generation, request);
    assert.equal(repeated.revision, created.revision + 1);
    assert.equal(repeated.generation, generation);
    assert.equal((await post(url, 'habits', generation, { ...habit, title: 'Outro' })).code, 'key_conflict');
    const data = await read(url);
    assert.equal(data.revision, reopened.revision);
    assert.equal(data.status, 'complete');
    const [item] = data.items;
    assert.equal(item.kind, 'daily');
    assert.equal(item.isCompleted, false);
    assert.equal(item.creditDay, day);
    assert.deepEqual(item.validSequences, [1]);
    const corrected = await post(url, 'correct', generation, { ...request, key: 'fix', targetSequence: 1 });
    assert.equal(corrected.status, 200);
    assert.deepEqual((await read(url)).items[0].validSequences, []);
    const future = await read(url, '2028-03-02');
    assert.equal(future.status, 'future');
    assert.equal(future.progress, null);
});

test('HTTP confirma uma única posição na disputa e apresenta escolha sem gravação', async t => {
    const url = await listen(t);
    const { generation } = await read(url);
    const goal = { key: 'goal', id: 'run', title: 'Correr', quota: 1, start: '2028-02-28' };
    const created = await post(url, 'goals', generation, goal);
    assert.equal(created.status, 200);
    const [slot] = (await read(url)).goals[0].slots;
    assert.equal(slot.date, null);
    const results = await Promise.all(['A', 'B'].map(key =>
        post(url, 'perform', generation, { id: goal.id, key, day, instant, action: { kind: 'select' } })));
    assert.equal(results.find(result => result.status === 409).code, 'choice');
    assert.equal(results.find(result => result.status === 200).result.occurrenceId, slot.id);
    const after = await read(url);
    assert.equal(after.revision, created.revision + 1);
    assert.equal(after.goals[0].slots[0].date, day);
    assert.equal(after.totals.activity, 1);
});

test('bloqueio de escrita retorna 503 e libera reenvio do mesmo corpo', async t => {
    const path = join(temporary(), 'lock.sqlite');
    const url = await listen(t, path);
    const { generation } = await read(url);
    const locker = new DatabaseSync(path);
    locker.exec('BEGIN IMMEDIATE');
    try {
        assert.equal((await post(url, 'habits', generation, habit)).status, 503);
    } finally {
        locker.exec('ROLLBACK');
        locker.close();
    }
    assert.equal((await post(url, 'habits', generation, habit)).status, 200);
});

test('backup e restauração rejeitam arquivos inválidos e destino existente', async () => {
    const { backupDatabase, restoreDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
    const dir = temporary();
    const source = join(dir, 'original.sqlite');
    openStore(source).close();
    const original = readFileSync(source);
    for (const operation of [backupDatabase, restoreDatabase]) {
        await assert.rejects(async () => operation(source, source));
    }
    for (const [label, sql] of Object.entries({
        foreign: 'CREATE TABLE other (n INTEGER)',
        future: 'PRAGMA user_version = 99',
        schema: 'DROP TABLE events',
        truncated: null
    })) {
        const damaged = join(dir, label + '.sqlite');
        if (label !== 'foreign') writeFileSync(damaged, sql ? original : original.subarray(0, 100));
        if (sql) {
            const db = new DatabaseSync(damaged);
            db.exec(sql);
            db.close();
        }
        const bytes = readFileSync(damaged);
        await assert.rejects(async () => restoreDatabase(damaged, damaged + '.restored'));
        assert.deepEqual(readFileSync(damaged), bytes);
    }
    assert.deepEqual(readFileSync(source), original);
});

test('interrupção e gravação concorrente durante backup preservam um estado completo', async () => {
    const { backupDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
    const dir = temporary();
    const path = join(dir, 'source.sqlite');
    // O callback síncrono precisa concluir a escrita enquanto a leitura continua aberta.
    const config = new DatabaseSync(path);
    config.exec('PRAGMA journal_mode = WAL');
    config.close();
    const store = openStore(path);
    store.createHabit({ ...habit, title: 'A'.repeat(512000) });
    const before = store.snapshot(day);
    const interruption = () => { throw new Error('interrupção'); };
    await assert.rejects(backupDatabase(path, join(dir, 'fail.sqlite'), { progress: interruption }));
    assert.deepEqual(store.snapshot(day), before);

    const copy = join(dir, 'copy.sqlite');
    let wrote = false;
    await backupDatabase(path, copy, {
        progress() {
            if (wrote) return;
            wrote = true;
            store.createHabit({ ...habit, id: 'walk', key: 'walk' });
        }
    });
    assert.ok(wrote);
    const after = store.snapshot(day);
    store.close();
    const reader = openStore(copy);
    const snapshot = reader.snapshot(day);
    reader.close();
    assert.deepEqual(snapshot, snapshot.revision === before.revision ? before : after);
});

test('Host divergente impede leitura do dia', async t => {
    const url = await listen(t);
    const status = await new Promise((resolve, reject) => {
        get(url + '/api/days/' + day, { headers: { Host: 'example.org' } }, response => {
            response.resume();
            resolve(response.statusCode);
        }).on('error', reject);
    });
    assert.equal(status, 403);
});

test('outra intenção com o mesmo id de hábito exige revisão de estado', async t => {
    const url = await listen(t);
    const { generation } = await read(url);
    assert.equal((await post(url, 'habits', generation, habit)).status, 200);
    const duplicate = await post(url, 'habits', generation, { ...habit, key: 'other' });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.code, 'state_conflict');
    assert.equal((await read(url)).revision, 1);
});

test('restauração recusa uma tabela com colunas iguais e sem chave primária', async () => {
    const { restoreDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
    const dir = temporary();
    const source = join(dir, 'incompatible.sqlite');
    openStore(source).close();
    const db = new DatabaseSync(source);
    db.exec(`
        CREATE TABLE replacement AS SELECT singleton, generation FROM lineage;
        DROP TABLE lineage;
        ALTER TABLE replacement RENAME TO lineage;
    `);
    db.close();
    const before = readFileSync(source);

    await assert.rejects(restoreDatabase(source, join(dir, 'restored.sqlite'), {}));
    assert.deepEqual(readFileSync(source), before);
});

test('HTTP recusa ações internas de espera e cancelamento sem gravar', async t => {
    const url = await listen(t);
    const { generation } = await read(url);
    const goal = { key: 'goal', id: 'run', title: 'Correr', quota: 1, start: '2028-02-28' };
    await post(url, 'goals', generation, goal);
    const before = await read(url);

    for (const kind of ['cancel', 'wait']) {
        const body = { key: kind, id: goal.id, day, instant, action: { kind } };
        const result = await post(url, 'perform', generation, body);

        assert.equal(result.status, 422);
        assert.equal(result.field, 'action');
        assert.deepEqual(await read(url), before);
    }
});

for (const [problem, change] of Object.entries({
    'índice ausente': 'DROP INDEX plan_by_day',
    'primeiro evento com sequência 3': 'UPDATE events SET sequence = 3'
})) {
    test('restauração recusa cópia com ' + problem, async () => {
        const { restoreDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
        const dir = temporary();
        const source = join(dir, 'damaged.sqlite');
        const store = openStore(source);
        const result = store.createHabit(habit);
        store.complete({ ...result, key: 'done', day, instant });
        store.close();
        const db = new DatabaseSync(source);
        db.exec(change);
        db.close();
        const before = readFileSync(source);

        await assert.rejects(restoreDatabase(source, join(dir, 'restored.sqlite'), {}));
        assert.deepEqual(readFileSync(source), before);
    });
}

test('aba antiga não pode reenviar uma operação já presente no backup restaurado', async t => {
    const { backupDatabase, restoreDatabase } = await import('../../src/infrastructure/sqlite/backup.js');
    const dir = temporary();
    const source = join(dir, 'source.sqlite');
    const copy = join(dir, 'copy.sqlite');
    const target = join(dir, 'restored.sqlite');
    const store = openStore(source);
    const { generation } = store.snapshot(day);
    store.mutate('createHabit', habit, generation);
    store.close();
    await backupDatabase(source, copy);
    await restoreDatabase(copy, target);
    const url = await listen(t, target);
    const before = await read(url);

    const replay = await post(url, 'habits', generation, habit);
    const fresh = await post(url, 'habits', generation, { ...habit, id: 'walk', key: 'walk' });

    assert.notEqual(before.generation, generation);
    for (const response of [replay, fresh]) {
        assert.equal(response.status, 409);
        assert.equal(response.code, 'generation_conflict');
    }
    assert.deepEqual(await read(url), before);
});
