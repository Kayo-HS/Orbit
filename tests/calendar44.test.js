import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function calendar() {
    const source = readFileSync(new URL('../panel/calendar.js', import.meta.url), 'utf8');
    const context = { window: {} };
    runInNewContext(source, context);
    return context.window.orbitCalendar;
}

function partial(day, planned) {
    return {
        day, status: 'partial', progress: 1 / planned,
        totals: { coverage: 'known', completed: 1, planned, bonus: 0, activity: 1 }
    };
}

test('a grade anual alinha domingos e inclui a coluna 54 de 2028', () => {
    const { annualPosition, nextIndex } = calendar();
    const first = annualPosition('2026-01-01');
    assert.equal(first.row, 5);
    assert.equal(first.column, 1);
    assert.equal(annualPosition('2026-12-31').column, 53);
    assert.equal(annualPosition('2028-02-29').row, 3);
    assert.equal(annualPosition('2028-12-31').column, 54);
    assert.equal(nextIndex('ArrowRight', 58, 366, true), 65);
    assert.equal(nextIndex('ArrowUp', 58, 366, true), 57);
});

test('navegação mensal respeita os limites do seletor anual', () => {
    const { adjacentMonth } = calendar();
    assert.equal(adjacentMonth(9998, 12, 1), null);
    assert.equal(adjacentMonth(1000, 1, -1), null);
    assert.equal(adjacentMonth(2028, 1, -1).toISOString().slice(0, 10), '2027-12-01');
});

test('Setas avançam por dia ou semana sem sair do calendário disponível', () => {
    const { nextIndex } = calendar();
    assert.equal(nextIndex('ArrowRight', 58, 366), 59);
    assert.equal(nextIndex('ArrowDown', 58, 366), 65);
    assert.equal(nextIndex('ArrowUp', 0, 366), 0);
    assert.equal(nextIndex('ArrowRight', 365, 366), 365);
    assert.equal(nextIndex('Tab', 1, 366), undefined);
});

test('Intensidade e descrição distinguem um crédito em quatro de um em cinco', () => {
    const { describe, intensity } = calendar();
    const fourth = partial('2028-02-29', 4);
    const fifth = partial('2028-02-28', 5);

    assert.match(describe(fourth), /29\/02\/2028.*1 de 4.*25%/);
    assert.match(describe(fifth), /20%/);
    assert.ok(intensity(fourth) > intensity(fifth));
});

test('Cobertura exclui o futuro e a comparação usa somente os pares conhecidos', () => {
    const { summarize, compare, describe } = calendar();
    const unknown = { day: '2028-02-27', status: 'unknown', progress: null };
    const future = { day: '2028-03-01', status: 'future', progress: null };
    const days = [unknown, partial('2028-02-28', 4), partial('2028-02-29', 5), future];
    const previous = [partial('2027-02-27', 4), partial('2027-02-28', 5)];

    assert.equal(summarize(days).known, 2);
    assert.equal(summarize(days).elapsed, 3);
    assert.equal(compare(days, previous).pairs, 1);
    assert.doesNotMatch(describe(unknown), /0%/);
    assert.doesNotMatch(describe(future), /0%/);
});
