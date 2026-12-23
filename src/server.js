import { createServer as httpServer } from 'node:http';
import { lstatSync, realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import lucide from '../panel/assets/lucide/catalog.json' with { type: 'json' };
import { localToday, readDay, readYear } from './application/day.js';
import { openStore } from './infrastructure/sqlite/repository.js';
import { checkDay, readInput, RequestError } from './httpInput.js';

const loopback = '127.0.0.1';
const receiveTimeout = 5000;
const assets = new Map([
    ['/', { name: 'index.html', media: 'text/html' }],
    ['/app.js', { name: 'app.js', media: 'text/javascript' }],
    ['/icons.js', { name: 'icons.js', media: 'text/javascript' }],
    ['/icons.css', { name: 'icons.css', media: 'text/css' }],
    ['/preferences.js', { name: 'preferences.js', media: 'text/javascript' }],
    ['/preferences.css', { name: 'preferences.css', media: 'text/css' }],
    ['/assets/lucide/catalog.json', { name: 'assets/lucide/catalog.json', media: 'application/json' }],
    ['/assets/lucide/LICENSE', { name: 'assets/lucide/LICENSE', media: 'text/plain' }],
    ['/calendar.js', { name: 'calendar.js', media: 'text/javascript' }],
    ['/calendar.css', { name: 'calendar.css', media: 'text/css' }],
    ['/style.css', { name: 'style.css', media: 'text/css' }]
]);

// Se o catálogo local estiver inválido, não exponha caminhos fora da biblioteca.
for (const id of Object.keys(lucide)) {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Identificador Lucide inválido.');
    const name = 'assets/lucide/' + id + '.svg';
    assets.set('/' + name, { name, media: 'image/svg+xml' });
}

const commands = new Map([
    ['/api/habits', 'createHabit'],
    ['/api/archive', 'archive'],
    ['/api/reactivate', 'reactivate'],
    ['/api/delete', 'delete'],
    ['/api/edit', 'edit'],
    ['/api/goals', 'createGoal'],
    ['/api/complete', 'complete'],
    ['/api/reopen', 'reopen'],
    ['/api/perform', 'perform'],
    ['/api/correct', 'correct']
]);

function json(response, status, value) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(value));
}

function failure(response, error, method) {
    if (error instanceof RequestError) return json(response, error.status, error.payload);
    if (['generation_conflict', 'key_conflict', 'state_conflict', 'revision_conflict'].includes(error.code)) {
        return json(response, 409, { code: error.code });
    }
    if (error.code === 'not_found') return json(response, 404, { code: error.code });
    if (error.code === 'ERR_SQLITE_ERROR' && [5, 6].includes(error.errcode & 255)) {
        return json(response, 503, { code: 'busy' });
    }
    if (error instanceof RangeError || error instanceof TypeError) {
        const field = {
            createGoal: 'reservations', createHabit: 'start', correct: 'targetSequence',
            perform: 'action', complete: 'occurrenceId', reopen: 'occurrenceId', edit: 'rule'
        }[method] ?? 'day';
        return json(response, 422, { code: 'invalid_field', field });
    }
    return json(response, 500, { code: 'internal_error' });
}

function checkAddress(request) {
    const host = loopback + ':' + request.socket.localPort;
    const { host: suppliedHost, origin } = request.headers;
    if (suppliedHost !== host || request.headersDistinct.host?.length !== 1) {
        throw new RequestError(403, 'invalid_host');
    }
    if ((origin !== undefined || request.method === 'POST') && origin !== 'http://' + host) {
        throw new RequestError(403, 'invalid_origin');
    }
}

async function route(request, response, store, today, command) {
    checkAddress(request);
    const asset = assets.get(request.url);
    const day = /^\/api\/days\/([^/?]+)$/.exec(request.url)?.[1];
    const year = /^\/api\/years\/([^/?]+)$/.exec(request.url)?.[1];
    if (!command && !asset && !day && !year) throw new RequestError(404, 'not_found');
    const allowed = command ? 'POST' : 'GET';
    if (request.method !== allowed) {
        response.setHeader('Allow', allowed);
        throw new RequestError(405, 'method_not_allowed');
    }
    if (asset) {
        const bytes = await readFile(new URL('../panel/' + asset.name, import.meta.url));
        response.writeHead(200, { 'Content-Type': asset.media + '; charset=utf-8' });
        response.end(bytes);
        return;
    }
    if (year) {
        if (!/^\d{4}$/.test(year) || Number(year) > 9998) throw new RequestError(422, 'invalid_field', 'year');
        return json(response, 200, readYear(store, year, today()));
    }
    if (day) {
        checkDay(day);
        return json(response, 200, readDay(store, day, today()));
    }

    const generation = request.headers['x-orbit-generation'];
    if (!generation) throw new RequestError(428, 'generation_required');
    const input = await readInput(request, command);
    const confirmation = store.mutate(command, input, generation);
    if (confirmation.result.kind === 'choice') {
        const { kind, ...options } = confirmation.result;
        return json(response, 409, { code: kind, ...options });
    }
    json(response, 200, confirmation);
}

export function createServer({ store, today = localToday }) {
    // Estes limites cobrem a recepção HTTP. A espera pela escrita é controlada pelo SQLite.
    const options = {
        headersTimeout: receiveTimeout,
        requestTimeout: receiveTimeout,
        connectionsCheckingInterval: 500
    };
    return httpServer(options, (request, response) => {
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('X-Content-Type-Options', 'nosniff');
        response.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
        const command = commands.get(request.url);
        route(request, response, store, today, command).catch(error => {
            if (response.headersSent || response.destroyed) return;
            if (!request.complete) response.setHeader('Connection', 'close');
            failure(response, error, command);
        });
    });
}

function privateDatabasePath(path) {
    // Resolver também links nos diretórios antes de criar o arquivo e seus auxiliares.
    const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
    const absolute = resolve(path);
    const destination = join(realpathSync(dirname(absolute)), basename(absolute));
    const existing = lstatSync(destination, { throwIfNoEntry: false });
    if (destination.startsWith(root + sep) || (existing && !existing.isFile())) {
        throw new Error('Destino inválido');
    }
    return destination;
}

function start(path, port = '4317') {
    if (!path || !/^\d+$/.test(port) || Number(port) > 65535) {
        throw new Error('Argumentos inválidos');
    }
    process.umask(0o077);
    const store = openStore(privateDatabasePath(path));
    const server = createServer({ store });
    server.once('close', () => store.close());
    server.once('error', () => {
        console.error('Não foi possível iniciar o servidor local.');
        server.close();
        process.exitCode = 1;
    });
    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.once(signal, () => server.close());
    }
    server.listen(Number(port), loopback, () => {
        console.log('http://' + loopback + ':' + server.address().port + '/');
    });
}

if (import.meta.main) {
    try {
        start(...process.argv.slice(2));
    } catch {
        console.error('Verifique a base e a porta. Uso: node src/server.js <base> [porta]');
        process.exitCode = 1;
    }
}
