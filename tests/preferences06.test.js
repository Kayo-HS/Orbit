import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function preferences() {
    const context = { window: {} };
    const source = readFileSync(new URL('../panel/preferences.js', import.meta.url), 'utf8');
    runInNewContext(source, context);
    return context.window.OrbitPreferences;
}

test('o número do dia acompanha o contraste da intensidade efetiva', () => {
    const { tokens, cellText } = preferences();
    const dark = tokens({}, true);
    const light = tokens({}, false);
    assert.equal(cellText(dark, 83), '#000000');
    assert.equal(cellText(dark, 5), '#ffffff');
    assert.equal(cellText(light, 83), '#ffffff');
    assert.equal(cellText(light, 5), '#000000');
});

test('preferências anteriores conservam a ordem manual, a barra e o tema', () => {
    const { normalize } = preferences();
    const previous = { ids: ['b', 'a'], order: 'manual', compact: true, theme: 'dark' };

    const current = normalize(previous);

    assert.deepEqual([...current.ids], previous.ids);
    assert.equal(current.order, 'manual');
    assert.equal(current.compact, true);
    assert.equal(current.theme, 'dark');
    assert.equal(current.palette, 'mint');
    assert.equal(current.map, 'visible');
    assert.equal(current.completed, 'original');
});

test('reler o JSON preserva as escolhas e descarta cores e campos inválidos', () => {
    const { normalize } = preferences();
    const input = {
        palette: 'violet', completed: 'grupo', map: 'hidden', ids: 7,
        colors: { gold: '#123456', card: 'url(exemplo)', other: '#ffeedd' }
    };

    const first = normalize(input);
    const reloaded = normalize(JSON.parse(JSON.stringify(first)));

    assert.equal(JSON.stringify(reloaded), JSON.stringify(first));
    assert.equal(reloaded.map, 'hidden');
    assert.equal(reloaded.completed, 'grupo');
    assert.equal(reloaded.palette, 'violet');
    assert.equal(reloaded.colors.gold, '#123456');
    assert.equal(reloaded.colors.card, undefined);
    assert.equal(reloaded.colors.other, undefined);
    assert.equal(reloaded.ids.length, 0);
    assert.equal(normalize(null).theme, 'auto');
});

test('paleta independente do modo e contraste de texto em superfícies personalizadas', () => {
    const { tokens, foreground } = preferences();

    assert.equal(tokens({}, true).card, '#1a1b28');
    assert.equal(tokens({ palette: 'violet' }, true).ink, '#bba1ff');
    assert.equal(tokens({ colors: { card: '#ffffff' } }, true).text, '#000000');
    assert.equal(tokens({ colors: { card: '#000000' } }, false).text, '#ffffff');
    assert.equal(foreground('#757575'), '#ffffff');
    assert.equal(foreground('#767676'), '#000000');
});
