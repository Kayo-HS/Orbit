import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../src/infrastructure/sqlite/repository.js';

function generation(path) {
    using database = new DatabaseSync(path, { readOnly: true });
    return database.prepare('SELECT generation FROM lineage').get().generation;
}

test('CLI restaura em cópia privada e conserva a geração ativa e a do backup', () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'orbit cli '));
    const tools = join(dataDir, 'tools');
    mkdirSync(tools);
    mkdirSync(join(dataDir, 'backups'));
    const cli = join(tools, 'cli.mjs');
    copyFileSync('scripts/cli.mjs', cli);
    const installation = {
        dataDir, appDir: process.cwd(), version: '0.1.0', revision: 'a'.repeat(40),
        port: 4317, unitPath: join(dataDir, 'orbit.service')
    };
    writeFileSync(join(tools, 'install.json'), JSON.stringify(installation));
    const active = join(dataDir, 'orbit.sqlite');
    openStore(active).close();
    const original = generation(active);
    const run = (...args) => execFileSync(process.execPath, [cli, ...args], {
        encoding: 'utf8', stdio: 'pipe'
    }).trim();

    const backup = run('backup');
    const restored = run('restore', backup);

    assert.equal(generation(active), original);
    assert.equal(generation(backup), original);
    assert.notEqual(generation(restored), original);
    assert.equal(statSync(restored).mode & 0o777, 0o600);
    assert.equal(statSync(backup).mode & 0o777, 0o600);
    assert.throws(() => run('restore', backup, active));
    assert.match(run('--version'), /0\.1\.0.*experimental.*a{40}.*ferramentas/s);
});

test('conflito de porta indica alternativa e mantém o processo alheio', async () => {
    const { checkPort } = await import('../scripts/cli.mjs');
    const { createServer } = await import('node:net');
    const other = createServer();
    await new Promise(resolve => other.listen(0, '127.0.0.1', resolve));

    try {
        await assert.rejects(checkPort(other.address().port), /http:\/\/127\.0\.0\.1:\d+\//);
        assert.equal(other.listening, true);
    } finally {
        other.close();
    }
});

test('a escuta aceita somente o servidor com a base instalada', async () => {
    const { ownsListener } = await import('../scripts/cli.mjs');
    const { spawn } = await import('node:child_process');
    const { once } = await import('node:events');
    const dataDir = mkdtempSync(join(tmpdir(), 'orbit escuta '));
    const appDir = process.cwd();
    const { createServer } = await import('node:net');
    const probe = createServer();
    await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
    const preferred = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    const server = spawn(process.execPath, [
        join(appDir, 'src/server.js'), join(dataDir, 'orbit.sqlite'), String(preferred)
    ]);
    try {
        const [message] = await once(server.stdout, 'data', { signal: AbortSignal.timeout(5000) });
        const port = Number(new URL(message.toString()).port);
        const pid = String(server.pid);
        assert.equal(ownsListener({ appDir, dataDir, port }, pid), true);
        assert.equal(ownsListener({ appDir, dataDir: appDir, port }, pid), false);
    } finally {
        if (server.kill()) {
            await once(server, 'exit');
        }
    }
});
