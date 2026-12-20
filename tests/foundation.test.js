import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../package.json' with { type: 'json' };

test('o pacote declara módulos ES para arquivos JavaScript', () => {
  assert.equal(manifest.type, 'module');
});
