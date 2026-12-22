import test from 'node:test';
import assert from 'node:assert/strict';
import { planningRule, planForDay, profile } from '../src/application/habits.js';
import { readYear } from '../src/application/day.js';

const today = '2028-01-31';
const base = { id: 'ler', start: today, today };

test('mensal conserva a âncora e inclui o último dia da vigência', () => {
    const rule = planningRule({
        ...base,
        rule: { type: 'monthly', missing: 'last', end: '2028-02-29' }
    }, 2);

    assert.equal(planForDay(rule, '2028-02-29').occurrences.length, 1);
    assert.equal(planForDay(rule, '2028-03-31').occurrences.length, 0);
    assert.equal(rule.version, 2);
});

test('dias fixos geram obrigações e a cota semanal gera vagas', () => {
    const fixed = planningRule({ ...base, rule: { type: 'weekly', weekdays: [1, 3, 5] } });
    const goal = planningRule({ ...base, rule: { type: 'goal', quota: 3 } });

    assert.equal(planForDay(fixed, today).occurrences.length, 1);
    assert.equal(planForDay(fixed, '2028-02-01').occurrences.length, 0);
    assert.equal(planForDay(goal, today).slots.length, 3);
    assert.throws(() => planningRule({ ...base, rule: { type: 'weekly', weekdays: [] } }));
});

test('alteração parcial preserva horário e permite remover categoria', () => {
    const current = profile({ category: 'Estudo', time: '06:30' });
    const updated = profile({ category: '' }, current);

    assert.equal(updated.time, '06:30');
    assert.equal(updated.category, '');
    assert.throws(() => profile({ time: '27:00' }));
});

test('ano consulta uma única faixa e aplica o cálculo diário em 29/02', () => {
    const totals = { coverage: 'known', planned: 5, completed: 1, activity: 1, bonus: 0 };
    const store = {
        range(start, end, date) {
            assert.deepEqual([start, end, date], ['2028-01-01', '2029-01-01', '2028-02-29']);
            return { revision: 4, generation: 'a', days: [
                { day: '2028-02-29', totals },
                { day: '2028-03-01', totals }
            ] };
        }
    };

    const result = readYear(store, '2028', '2028-02-29');
    assert.equal(result.days[0].progress, 0.2);
    assert.equal(result.days[1].status, 'future');
    assert.equal(result.revision, 4);
});
