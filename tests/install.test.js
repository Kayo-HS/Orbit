import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveRelease, verifyPanel } from '../scripts/install.mjs';

test('a versão nova exige tag anotada e pacote da mesma versão', () => {
    const revision = 'a'.repeat(40);
    const answers = new Map([
        ['cat-file -t refs/tags/v0.2.0', 'tag'],
        ['rev-parse refs/tags/v0.2.0^{commit}', revision],
        ['show ' + revision + ':package.json', '{"version":"0.2.0"}']
    ]);
    const git = (...args) => answers.get(args.join(' '));

    assert.equal(resolveRelease('v0.2.0', git), revision);
    answers.set('show ' + revision + ':package.json', '{"version":"0.1.0"}');
    assert.throws(() => resolveRelease('v0.2.0', git), /pacote/);
    answers.set('cat-file -t refs/tags/v0.2.0', 'commit');
    assert.throws(() => resolveRelease('v0.2.0', git), /anotada/);
});

test('verifica o painel completo e recusa seletor empacotado sem catálogo', () => {
    const incomplete = mkdtempSync(join(tmpdir(), 'orbit incompleto '));
    writeFileSync(join(incomplete, 'index.html'), '<script src="./icons.js"></script>');
    writeFileSync(join(incomplete, 'icons.js'), '/* teste */');

    assert.doesNotThrow(() => verifyPanel('panel'));
    assert.throws(() => verifyPanel(incomplete), /catalog.json/);
});

function sandbox() {
    const home = mkdtempSync(join(tmpdir(), "Orbit teste ' % "));
    const data = join(home, 'dados');
    const config = join(home, 'config');
    return {
        root: join(data, 'orbit'),
        launcher: join(home, '.local/bin/orbit'),
        unit: join(config, 'systemd/user/orbit.service'),
        install() {
            return spawnSync(process.execPath, ['scripts/install.mjs', '4391', 'v0.1.0'], {
                env: { HOME: home, XDG_DATA_HOME: data, XDG_CONFIG_HOME: config },
                encoding: 'utf8'
            });
        }
    };
}

test('instala a revisão experimental com caminhos especiais sem criar banco nem substituir arquivos', () => {
    const user = sandbox();

    const result = user.install();

    assert.equal(result.status, 0, result.stderr);
    const manifest = JSON.parse(readFileSync(join(user.root, 'tools/install.json')));
    assert.equal(manifest.revision, '62dc5554ef0996651c95be8ed9366c3432c61a53');
    assert.equal(manifest.port, 4391);
    assert.equal(manifest.unitPath, user.unit);
    assert.equal(statSync(user.root).mode & 0o777, 0o700);
    assert.equal(statSync(join(user.root, 'backups')).mode & 0o777, 0o700);
    assert.equal(statSync(user.launcher).mode & 0o777, 0o700);
    assert.match(readFileSync(user.unit, 'utf8'), /UMask=0077/);
    assert.ok(existsSync(join(manifest.appDir, 'src/server.js')));
    assert.ok(!existsSync(join(manifest.appDir, '.git')));
    assert.ok(!existsSync(join(user.root, 'orbit.sqlite')));
    const version = spawnSync(user.launcher, ['--version'], { encoding: 'utf8' });
    assert.equal(version.status, 0);
    assert.match(version.stdout, /Orbit 0\.1\.0 experimental.*ferramentas 0\.2\.0/s);
    const original = readFileSync(user.launcher);
    assert.notEqual(user.install().status, 0);
    assert.deepEqual(readFileSync(user.launcher), original);
});

test('preserva uma base anterior e recusa instalação parcial', () => {
    const user = sandbox();
    mkdirSync(user.root, { recursive: true });
    const database = join(user.root, 'orbit.sqlite');
    writeFileSync(database, 'fictício');

    const result = user.install();

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /existente/);
    assert.equal(readFileSync(database, 'utf8'), 'fictício');
    assert.ok(!existsSync(user.launcher));
    assert.ok(!existsSync(user.unit));
});
