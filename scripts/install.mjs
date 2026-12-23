import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import 'node:sqlite';
import metadata from '../package.json' with { type: 'json' };

const currentTag = 'v' + metadata.version;
const legacyRevision = '62dc5554ef0996651c95be8ed9366c3432c61a53';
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

function runGit(...args) {
    return execFileSync('/usr/bin/git', ['--no-replace-objects', ...args], { cwd: repository });
}

export function resolveRelease(tag, git) {
    if (tag !== 'v0.1.0' && tag !== currentTag) {
        throw new Error('Versão desconhecida.');
    }
    const ref = 'refs/tags/' + tag;
    // O primeiro marco foi local. O commit também está no histórico da main.
    if (tag === 'v0.1.0' && !git('tag', '--list', tag).length) return legacyRevision;
    if (git('cat-file', '-t', ref).toString().trim() !== 'tag') {
        throw new Error('É necessária uma tag anotada.');
    }
    const revision = git('rev-parse', ref + '^{commit}').toString().trim();
    if (tag === 'v0.1.0' && revision !== legacyRevision) {
        throw new Error('A tag diverge da revisão experimental aprovada.');
    }
    const release = JSON.parse(git('show', revision + ':package.json'));
    if ('v' + release.version !== tag) {
        throw new Error('A versão do pacote diverge da tag.');
    }
    return revision;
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

function install(portText = '4317', tag = currentTag) {
    process.umask(0o077);
    const port = Number(portText);
    if (process.argv.length > 4 || !/^\d+$/.test(portText) || port < 1 || port > 65535) {
        throw new Error('Uso: node scripts/install.mjs [porta de 1 a 65535] [versão com v]');
    }
    const { dataDir, unitPath, launcher } = installationPaths();
    const appDir = join(dataDir, 'releases', tag);
    const tools = join(dataDir, 'tools');
    const cli = join(tools, 'cli.mjs');
    const revision = resolveRelease(tag, runGit);
    const toolsVersion = metadata.version;
    const manifest = { revision, version: tag.slice(1), toolsVersion, port, dataDir, appDir, unitPath };
    const archive = runGit('archive', revision, 'src', 'panel', 'package.json');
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
        install(process.argv[2], process.argv[3]);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
