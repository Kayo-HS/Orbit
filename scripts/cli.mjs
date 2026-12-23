import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const service = 'orbit.service';
const loopback = '127.0.0.1';
const usage = 'Uso: orbit start|stop|restart|status|open|backup|restore <arquivo>|--version';

function systemctl(...args) {
    return execFileSync('/usr/bin/systemctl', ['--user', ...args, service], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
    });
}

function serviceState(config) {
    const output = systemctl('show', '--property=FragmentPath,MainPID,ActiveState,NeedDaemonReload,DropInPaths');
    const fields = Object.fromEntries(output.trim().split('\n').map(line => {
        const split = line.indexOf('=');
        return [line.slice(0, split), line.slice(split + 1)];
    }));
    if (fields.DropInPaths || fields.FragmentPath !== config.unitPath || fields.NeedDaemonReload !== 'no') {
        throw new Error('Unidade divergente ou desatualizada. Confira orbit.service antes de continuar.');
    }
    return fields;
}

// No Linux a escuta pertence à instalação somente se o processo da unidade
// executa a cópia esperada e possui o socket da porta anunciada.
export function ownsListener(config, pid) {
    if (!/^[1-9]\d*$/.test(pid)) return false;
    const processDir = '/proc/' + pid;
    const expected = [
        process.execPath, join(config.appDir, 'src/server.js'),
        join(config.dataDir, 'orbit.sqlite'), config.port, ''
    ].join('\0');
    if (readFileSync(join(processDir, 'cmdline'), 'utf8') !== expected) return false;

    const address = '0100007F:' + config.port.toString(16).toUpperCase().padStart(4, '0');
    const sockets = readFileSync('/proc/net/tcp', 'utf8').trim().split('\n');
    for (const row of sockets) {
        const [, local, , state, , , , , , inode] = row.trim().split(/\s+/);
        if (local !== address || state !== '0A') continue;
        const descriptors = join(processDir, 'fd');
        return readdirSync(descriptors).some(name => {
            try {
                return readlinkSync(join(descriptors, name)) === 'socket:[' + inode + ']';
            } catch (error) {
                if (error.code !== 'ENOENT') throw error;
                return false;
            }
        });
    }
    return false;
}

export async function checkPort(port) {
    const probe = createServer();
    const bind = candidate => new Promise((accept, reject) => {
        probe.once('error', reject);
        probe.listen(candidate, loopback, accept);
    });
    try {
        await bind(port);
    } catch (error) {
        if (error.code !== 'EADDRINUSE') throw error;
        await bind(0);
        const alternative = 'http://' + loopback + ':' + probe.address().port + '/';
        throw new Error('Porta ' + port + ' ocupada. Alternativa disponível para configuração: ' + alternative);
    } finally {
        if (probe.listening) probe.close();
    }
}

async function control(config, command) {
    const state = serviceState(config);
    const interrupts = command === 'stop' || command === 'restart';
    if (interrupts && state.MainPID !== '0' && !ownsListener(config, state.MainPID)) {
        throw new Error('Processo divergente ou ainda iniciando. Unidade preservada.');
    }
    if (command === 'stop') {
        systemctl('stop');
        return;
    }
    const starting = command === 'start' || command === 'restart';
    if (starting) {
        if (['inactive', 'failed'].includes(state.ActiveState)) await checkPort(config.port);
        systemctl(command);
    }
    const url = 'http://' + loopback + ':' + config.port + '/';
    for (let attempt = 0; attempt < 50; attempt++) {
        const current = serviceState(config);
        if (current.ActiveState === 'active' && ownsListener(config, current.MainPID)) {
            console.log('Orbit ativo em ' + url);
            if (command === 'open') execFileSync('/usr/bin/xdg-open', [url]);
            return;
        }
        if (!starting || current.ActiveState === 'failed') {
            throw new Error('Instância sem escuta confirmada. Estado da unidade: ' + current.ActiveState);
        }
        await delay(100);
    }
    throw new Error('Tempo esgotado aguardando a inicialização do Orbit.');
}

async function copy(config, source) {
    const modulePath = join(config.appDir, 'src/infrastructure/sqlite/backup.js');
    const { backupDatabase, restoreDatabase } = await import(pathToFileURL(modulePath));
    const backups = join(config.dataDir, 'backups');
    if (!lstatSync(backups).isDirectory()) throw new Error('Diretório de backups inválido.');
    const prefix = source ? 'restored-' : 'backup-';
    const destination = join(backups, prefix + randomUUID() + '.sqlite');
    if (source) {
        await restoreDatabase(resolve(source), destination);
    } else {
        await backupDatabase(join(config.dataDir, 'orbit.sqlite'), destination);
    }
    console.log(destination);
}

async function main(args) {
    process.umask(0o077);
    const config = JSON.parse(readFileSync(new URL('./install.json', import.meta.url), 'utf8'));
    const [command, source] = args;
    if (command === 'restore' && args.length === 2 && source) return copy(config, source);
    if (args.length !== 1) throw new Error(usage);
    if (command === 'backup') return copy(config);
    if (command === '--version') {
        console.log('Orbit ' + config.version + ' experimental · ' + config.revision);
        console.log('Orbit ferramentas ' + (config.toolsVersion ?? 'sem versão registrada'));
        return;
    }
    if (['start', 'stop', 'restart', 'status', 'open'].includes(command)) {
        return control(config, command);
    }
    throw new Error(usage);
}

if (import.meta.main) {
    main(process.argv.slice(2)).catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
