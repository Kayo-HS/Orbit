import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { readInput } from '../src/httpInput.js';

const habit = { id: 'a', key: 'b', today: '2028-02-29', title: 'Ler' };

function body(method, input) {
    const request = Readable.from([Buffer.from(JSON.stringify(input))]);
    request.headers = { 'content-type': 'application/json' };
    return readInput(request, method);
}

test('Cadastro aceita regra semanal e recusa opções internas ou de outra frequência', async () => {
    const rule = { type: 'weekly', weekdays: [1, 3] };
    const input = { ...habit, rule, time: '09:20' };
    assert.deepEqual(await body('createHabit', input), input);
    for (const extra of [{ changes: [] }, { include: [] }, { step: 1 }]) {
        await assert.rejects(body('createHabit', { ...habit, rule: { ...rule, ...extra } }), { status: 422 });
    }
});

test('Rejeita cota excessiva e identificação de tipo ambígua', async () => {
    for (const rule of [{ type: 'goal', quota: 1001 }, { type: ['daily'] }, null]) {
        await assert.rejects(body('createHabit', { ...habit, rule }), { status: 422 });
    }
});

test('Edição sem mudança ou com início sem regra não gera operação', async () => {
    const request = { id: 'a', key: 'x', today: habit.today, expectedRevision: 7 };
    await assert.rejects(body('edit', request), { status: 422 });
    await assert.rejects(body('edit', { ...request, start: '2028-03-01' }), { status: 422 });
    const valid = { ...request, category: '' };
    assert.deepEqual(await body('edit', valid), valid);
});

test('Exclusão exige revisão inteira não negativa e confirmação booleana explícita', async () => {
    const request = { id: 'a', key: 'x', today: habit.today, expectedRevision: 7, confirmed: true };
    assert.deepEqual(await body('delete', request), request);
    for (const invalid of [{ expectedRevision: -1 }, { expectedRevision: '7' }, { confirmed: 1 }]) {
        await assert.rejects(body('delete', { ...request, ...invalid }), { status: 422 });
    }
});
