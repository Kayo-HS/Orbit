import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { readInput } from '../src/httpInput.js';
import { createServer } from '../src/server.js';

test('a entrada aceita ícones legados, sequências Unicode e IDs Lucide sem truncar', async () => {
    for (const icon of ['●', '👨‍👩‍👧‍👦', 'lucide:graduation-cap']) {
        const habit = { key: 'create', id: 'study', today: '2026-12-22', title: 'Estudar', icon };
        const request = Readable.from([Buffer.from(JSON.stringify(habit))]);
        request.headers = { 'content-type': 'application/json' };

        const input = await readInput(request, 'createHabit');

        assert.equal(input.icon, icon);
    }
});

test('o painel entrega recursos locais e somente os SVG do catálogo', async t => {
    const server = createServer({});
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const origin = 'http://127.0.0.1:' + server.address().port;
    async function resource(path, type) {
        const response = await fetch(origin + path);
        assert.equal(response.status, 200, path);
        assert.equal(response.headers.get('content-type'), type + '; charset=utf-8');
        return response.text();
    }

    const directory = '/assets/lucide/';
    const catalog = JSON.parse(await resource(directory + 'catalog.json', 'application/json'));
    assert.equal(Object.keys(catalog).length, 40);
    for (const id of Object.keys(catalog)) {
        assert.match(await resource(directory + id + '.svg', 'image/svg+xml'), /<svg/);
    }
    assert.ok(await resource(directory + 'LICENSE', 'text/plain'));
    for (const component of ['icons', 'preferences']) {
        assert.ok(await resource('/' + component + '.js', 'text/javascript'));
        assert.ok(await resource('/' + component + '.css', 'text/css'));
    }
    const unknown = await fetch(origin + directory + 'unknown.svg');
    assert.equal(unknown.status, 404);
});
