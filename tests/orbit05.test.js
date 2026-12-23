import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';
import { localToday } from '../src/application/day.js';

function install() {
    const home = mkdtempSync(join(tmpdir(), 'Orbit isolado '));
    const env = {
        HOME: home,
        XDG_CONFIG_HOME: join(home, 'config local'),
        XDG_DATA_HOME: join(home, 'dados privados'),
        PATH: '/usr/bin:/bin'
    };
    execFileSync(process.execPath, ['scripts/install.mjs', '4317', 'v0.1.0'], { env });
    const root = join(env.XDG_DATA_HOME, 'orbit');
    const launcher = join(home, '.local/bin/orbit');
    return {
        env,
        server: join(root, 'releases/v0.1.0/src/server.js'),
        database: join(root, 'orbit.sqlite'),
        orbit(...args) {
            return execFileSync(launcher, args, { env, cwd: home, encoding: 'utf8' }).trim();
        }
    };
}

// Executa o servidor da cópia sem usar o gerenciador de serviços da sessão.
async function withServer(app, database, run) {
    const child = spawn(process.execPath, [app.server, database, '0'], { env: app.env });
    const closed = once(child, 'close');
    const output = createInterface({ input: child.stdout });
    try {
        const { value } = await output[Symbol.asyncIterator]().next();
        assert.match(value, /^http:\/\/127\.0\.0\.1:\d+\/$/);
        await run(value);
    } finally {
        child.kill('SIGTERM');
        await closed;
    }
}

async function readDay(url, today) {
    const response = await fetch(url + 'api/days/' + today);
    assert.equal(response.status, 200);
    return response.json();
}

test('a cópia instalada persiste após reinício e restaura em outra geração sem alterar a original', async () => {
    const app = install();
    const today = localToday();
    const title = 'Ler ficção';
    let saved;
    let restored;
    await withServer(app, app.database, async url => {
        const initial = await readDay(url, today);
        const response = await fetch(url + 'api/habits', {
            method: 'POST',
            headers: {
                Origin: new URL(url).origin,
                'Content-Type': 'application/json',
                'X-Orbit-Generation': initial.generation
            },
            body: JSON.stringify({ id: 'livro', key: 'criar-livro', title, today, start: today })
        });
        assert.equal(response.status, 200);
        saved = await readDay(url, today);
        assert.equal(saved.items[0].title, title);

        const backup = app.orbit('backup');
        restored = app.orbit('restore', backup);
        assert.notEqual(restored, app.database);
        assert.notEqual(restored, backup);
        for (const file of [app.database, backup, restored]) {
            assert.equal(statSync(file).mode & 0o077, 0);
        }
    });

    await withServer(app, app.database, async url => {
        assert.deepEqual(await readDay(url, today), saved);
    });
    await withServer(app, restored, async url => {
        const copy = await readDay(url, today);
        assert.notEqual(copy.generation, saved.generation);
        assert.deepEqual(copy, { ...saved, generation: copy.generation });
    });
});

test('outro servidor na mesma porta falha e preserva a instância existente', async () => {
    const app = install();
    await withServer(app, app.database, async url => {
        const today = localToday();
        const initial = await readDay(url, today);
        const args = [app.server, app.database + '.other', new URL(url).port];
        const conflict = spawnSync(process.execPath, args, { env: app.env, timeout: 5000 });

        assert.ifError(conflict.error);
        assert.equal(conflict.status, 1);
        assert.deepEqual(await readDay(url, today), initial);
    });
});
