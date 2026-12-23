import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const catalog = JSON.parse(readFileSync('panel/assets/lucide/catalog.json'));
const icons = runInNewContext(readFileSync('panel/icons.js', 'utf8') + '\nOrbitIcons');

test('busca em português ignora acentos e caixa', () => {
    assert.ok(icons.matches('Programação', 'PROGRAMAÇAO'));
    assert.ok(icons.matches('Água', 'agua'));
    assert.equal(icons.matches('Estudo', 'sono'), false);
});

test('só resolve ícones Lucide conhecidos, mantendo os demais como texto', () => {
    assert.equal(Object.keys(catalog).length, 40);
    assert.equal(icons.source('lucide:book-open', catalog), './assets/lucide/book-open.svg');
    for (const value of ['lucide:../book-open', 'lucide:constructor', 'https://example.org', '👩‍💻', '<img>']) {
        assert.equal(icons.source(value, catalog), null);
    }
});
