import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import 'node:sqlite';

const tag = 'v0.1.0';
const revision = '62dc5554ef0996651c95be8ed9366c3432c61a53';
const repository = join(import.meta.dirname, '..');

function installationPaths() {
    const { HOME, XDG_DATA_HOME, XDG_CONFIG_HOME } = process.env;
    const dataDir = join(XDG_DATA_HOME || join(HOME, '.local/share'), 'orbit');
    const unitPath = join(XDG_CONFIG_HOME || join(HOME, '.config'), 'systemd/user/orbit.service');
    const launcher = join(HOME, '.local/bin/orbit');
    for (const path of [dataDir, unitPath, launcher]) {
        if (!isAbsolute(path) || /[\x00-\x1f]/.test(path)) {
            throw new Error('Use caminhos absolutos sem caracteres de controle.');
        }
        if (lstatSync(path, { throwIfNoEntry: false })) {
            throw new Error('Destino existente preservado: ' + path);
        }
    }
    return { dataDir, unitPath, launcher };
}

function runtimeArchive() {
    function git(...args) {
        return execFileSync('/usr/bin/git', ['--no-replace-objects', ...args], { cwd: repository });
    }
    // A tag é local. Clones do PR recebem o commit pelo histórico da main.
    if (git('tag', '--list', tag).length) {
        const target = git('rev-parse', 'refs/tags/' + tag + '^{commit}').toString().trim();
        if (target !== revision) {
            throw new Error('A tag diverge da revisão experimental aprovada.');
        }
    }
    return git('archive', revision, 'src', 'panel', 'package.json');
}

// Cada revisão leva seu próprio painel. O marco anterior ao seletor não usa Lucide.
export function verifyPanel(directory) {
    function requireFile(name) {
        if (!lstatSync(join(directory, name)).isFile()) {
            throw new Error('Recurso inválido no painel: ' + name);
        }
    }
    const html = readFileSync(join(directory, 'index.html'), 'utf8');
    const resources = Array.from(html.matchAll(/(?:src|href)="\.\/([\w.-]+\.(?:js|css))"/g),
        match => match[1]);
    for (const resource of resources) requireFile(resource);
    if (!resources.includes('icons.js')) return;

    const assets = 'assets/lucide/';
    const catalog = JSON.parse(readFileSync(join(directory, assets, 'catalog.json'), 'utf8'));
    requireFile(assets + 'LICENSE');
    for (const id of Object.keys(catalog)) {
        if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Identificador Lucide inválido.');
        requireFile(assets + id + '.svg');
    }
}

function service({ appDir, dataDir, port }) {
    // O systemd interpreta especificadores e variáveis mesmo entre aspas.
    function quote(path) {
        const escaped = path.replace(/["\\]/g, '\\$&')
            .replaceAll('%', '%%')
            .replaceAll('$', () => '$$');
        return '"' + escaped + '"';
    }
    const entry = quote(join(appDir, 'src/server.js'));
    const database = quote(join(dataDir, 'orbit.sqlite'));
    return [
        '[Unit]',
        'Description=Orbit experimental',
        '',
        '[Service]',
        'UMask=0077',
        'ExecStart=/usr/bin/node ' + entry + ' ' + database + ' ' + port,
        ''
    ].join('\n');
}

function install(portText = '4317') {
    process.umask(0o077);
    const port = Number(portText);
    if (process.argv.length > 3 || !/^\d+$/.test(portText) || port < 1 || port > 65535) {
        throw new Error('Uso: node scripts/install.mjs [porta de 1 a 65535]');
    }
    const { dataDir, unitPath, launcher } = installationPaths();
    const appDir = join(dataDir, 'releases', tag);
    const tools = join(dataDir, 'tools');
    const cli = join(tools, 'cli.mjs');
    const manifest = { revision, version: tag.slice(1), port, dataDir, appDir, unitPath };
    const archive = runtimeArchive();
    const controller = readFileSync(join(import.meta.dirname, 'cli.mjs'));

    for (const file of [dataDir, launcher, unitPath]) {
        mkdirSync(dirname(file), { recursive: true });
    }
    // A criação exclusiva reserva o destino inteiro antes de publicar o comando.
    mkdirSync(dataDir);
    mkdirSync(join(dataDir, 'backups'));
    mkdirSync(tools);
    mkdirSync(appDir, { recursive: true });
    execFileSync('/usr/bin/tar', ['--extract', '--directory', appDir, '--no-same-permissions'], {
        input: archive
    });
    verifyPanel(join(appDir, 'panel'));

    const exclusive = { flag: 'wx', mode: 0o600 };
    writeFileSync(cli, controller, exclusive);
    writeFileSync(join(tools, 'install.json'), JSON.stringify(manifest, null, 4) + '\n', exclusive);
    writeFileSync(unitPath, service(manifest), exclusive);
    const quotedCli = "'" + cli.replaceAll("'", "'\\''") + "'";
    const script = '#!/bin/sh\numask 077\nexec /usr/bin/node ' + quotedCli + ' "$@"\n';
    writeFileSync(launcher, script, { flag: 'wx', mode: 0o700 });
    console.log('Orbit experimental instalado em ' + appDir);
    console.log('Execute systemctl --user daemon-reload e depois use ' + launcher + ' start');
}

if (import.meta.main) {
    try {
        install(process.argv[2]);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
