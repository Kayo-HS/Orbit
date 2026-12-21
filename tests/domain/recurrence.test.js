import test from 'node:test';
import assert from 'node:assert/strict';
import { generateOccurrences, chooseSlot } from '../../src/domain/recurrence.js';
import { calculateDailyProgress } from '../../src/domain/dailyProgress.js';

const daily = { id: 'a', type: 'daily', start: '2028-02-28' };
const span = (start, end) => ({ start, end });
const dates = result => result.occurrences.map(o => o.date);

test('diária inclui 29/02 e exclui o fim', () => {
    const result = generateOccurrences(daily, span(daily.start, '2028-03-02'));
    assert.deepStrictEqual(dates(result), ['2028-02-28', '2028-02-29', '2028-03-01']);
    assert.deepStrictEqual(result.slots, []);
    assert.equal(new Set(result.occurrences.map(o => o.id)).size, 3);
});

const week = span(daily.start, '2028-03-06');
test('única respeita a âncora', () => {
    const once = { ...daily, type: 'once', start: '2028-02-29' };
    assert.deepStrictEqual(dates(generateOccurrences(once, week)), [once.start]);
});
test('semanal fixa em segunda, quarta e sexta', () => {
    const fixed = { ...daily, type: 'weekly', weekdays: [1, 3, 5] };
    assert.deepStrictEqual(dates(generateOccurrences(fixed, week)),
        ['2028-02-28', '2028-03-01', '2028-03-03']);
});

test('R4 — preferências independentes e março ancorado em 31', () => {
    for (const [year, last] of [[2027, 28], [2028, 29]]) {
        const monthly = { id: 'a', type: 'monthly', start: year + '-01-31' };
        const other = { ...monthly, id: 'b', missing: 'last' };
        const range = span(year + '-02-01', year + '-04-01');
        const results = [monthly, other].map(rule => dates(generateOccurrences(rule, range)));
        assert.deepStrictEqual(results, [[year + '-03-31'], [year + '-02-' + last, year + '-03-31']]);
    }
});
test('intervalo civil de três dias atravessa o ano', () => {
    const rule = { id: 'a', type: 'interval', start: '2027-12-30', step: 3 };
    for (const start of [rule.start, '2028-01-01']) {
        const expected = start === rule.start ? [start, '2028-01-02'] : ['2028-01-02'];
        assert.deepStrictEqual(dates(generateOccurrences(rule, span(start, '2028-01-03'))), expected);
    }
});

test('intervalo vazio não gera obrigações', () => {
    assert.deepStrictEqual(generateOccurrences(daily, span(week.start, week.start)), { occurrences: [], slots: [] });
});
test('rejeita datas inválidas, inversão, passo zero e tipos incorretos', () => {
    for (const range of [span(week.end, week.start), span('2027-02-29', week.end), span(week.start, '2028-04-31')]) {
        assert.throws(() => generateOccurrences(daily, range), RangeError);
    }
    for (const fields of [{ start: '2028-2-01' }, { type: 'interval', step: 0 },
        { type: 'weekly', weekdays: [7] }, { type: 'monthly', missing: 'roll' }]) {
        assert.throws(() => generateOccurrences({ ...daily, ...fields }, week), RangeError);
    }
    assert.throws(() => generateOccurrences({ ...daily, type: 'interval', step: '3' }, week), TypeError);
});

const goal = { ...daily, type: 'goal', quota: 3 };
const wed = '2028-03-01';
const fri = '2028-03-03';
const slots = (rule, range = week) => generateOccurrences(rule, range).slots;

test('primeira semana parcial respeita a preferência e o início semanal', () => {
    const partial = { ...goal, start: wed };
    assert.deepStrictEqual(slots(partial), []);
    assert.equal(slots({ ...partial, firstWeek: 'immediate' }).length, 3);
    assert.equal(slots(partial, span(week.end, '2028-03-13')).length, 3);
    assert.equal(slots({ ...partial, weekStart: 3 }).length, 3);
    assert.equal(slots(goal).length, 3);
    assert.deepStrictEqual(slots(goal, span(wed, wed)), []);
});
test('cota estável em recortes e após edição na quarta', () => {
    const revised = { ...goal, changes: [{ from: wed, version: 'v2', quota: 4 }] };
    const current = slots(goal);
    assert.equal(new Set(current.map(s => s.id)).size, 3);
    assert.deepStrictEqual(slots(revised, span(wed, week.end)), current);
    assert.equal(slots(revised, span(week.end, '2028-03-13')).length, 4);
});

const reserved = { ...goal, reservations: [
    { position: 1, date: week.start }, { position: 2, date: fri }
] };
test('reservas ocupam posições existentes, uma permanece livre', () => {
    const result = slots(reserved);
    assert.deepStrictEqual(result.map(s => s.date), [week.start, fri, null]);
    assert.deepStrictEqual(result.map(s => s.id), slots(goal).map(s => s.id));
    assert.throws(() => slots({ ...reserved, reservations: [...reserved.reservations,
        { position: 3, date: fri }], dailyLimit: 1 }), RangeError);
    assert.throws(() => slots({ ...reserved, reservations: [
        ...reserved.reservations, { position: 2, date: wed }
    ] }), RangeError);
});

test('última semana representável termina sem avançar além de 9999', () => {
    assert.equal(slots(goal, span('9999-12-29', '9999-12-31')).length, 3);
});

const full = { ...reserved, quota: 2 };
test('sem vaga livre exige escolha e preserva as reservas por padrão', () => {
    const original = slots(full);
    const id = original[1].id;
    const options = chooseSlot(full, wed);
    assert.deepStrictEqual(options, { kind: 'choice', advance: [id], extra: true });
    for (const kind of ['wait', 'cancel', 'extra']) {
        assert.deepStrictEqual(chooseSlot(full, wed, { kind }), { kind, slots: original });
    }
    const moved = chooseSlot(full, wed, { kind: 'advance', id });
    assert.deepStrictEqual(moved.slots, [original[0], { ...original[1], date: wed }]);
    assert.deepStrictEqual(slots(full), original);
    assert.throws(() => chooseSlot(full, wed, { kind: 'advance', id: original[0].id }), RangeError);
});
test('quarta livre e sexta reservada usam posições diferentes', () => {
    const free = chooseSlot(reserved, wed);
    assert.equal(free.kind, 'free');
    assert.equal(free.slots[2].date, wed);
    const booked = chooseSlot(reserved, fri);
    assert.equal(booked.kind, 'reserved');
    assert.deepStrictEqual(booked.slots, slots(reserved));
});


test('simulação de agregação — reabertura, reconclusão e sábado extra', () => {
    const free = chooseSlot(reserved, wed);
    const assigned = { ...goal, reservations: free.slots.map(({ date, position }) => ({ date, position })) };
    const ids = [week.start, wed, fri].map(date => chooseSlot(assigned, date).id);
    const events = [ids[0], ids[1], ids[1], ids[2]];
    const credits = new Set(events);
    assert.equal(credits.size, 3);
    assert.deepStrictEqual(slots(assigned), free.slots);
    assert.deepStrictEqual(slots(assigned), slots(assigned));
    const saturday = chooseSlot(assigned, '2028-03-04', { kind: 'extra' }, [...credits]);
    assert.deepStrictEqual(saturday.slots, free.slots);
    const totals = { planned: 4, completed: 4, activity: 4, bonus: 0, coverage: 'known', isFuture: false };
    const wednesday = events.filter(id => id === free.id);
    const updated = { ...totals, planned: totals.planned + 1,
        completed: totals.completed + new Set(wednesday).size, activity: totals.activity + wednesday.length };
    assert.deepStrictEqual([updated.planned, updated.completed, updated.bonus, updated.activity], [5, 5, 0, 6]);
    assert.deepStrictEqual(calculateDailyProgress(updated), { progress: 1, status: 'complete' });
    assert.deepStrictEqual(calculateDailyProgress({ ...totals, bonus: Number(saturday.kind === 'extra'), activity: 5 }),
        { progress: 1, status: 'golden' });
});

test('H1 — recuperação offline, folhas e união por identidade', () => {
    const rule = Object.freeze({ ...daily, changes: Object.freeze([
        Object.freeze({ from: wed, version: 'v2', leaves: Object.freeze(['x', 'y', 'z']) })
    ]) });
    const get = range => generateOccurrences(rule, range).occurrences;
    const all = get(week);
    assert.deepStrictEqual([week.start, '2028-02-29', wed].map(d => all.filter(o => o.date === d).length), [1, 1, 3]);
    const parts = [...get(span(week.start, fri)), ...get(span(wed, week.end))];
    assert.deepStrictEqual([...new Map(parts.map(o => [o.id, o])).values()], all);
    assert.deepStrictEqual(get(week), all);
});
test('pausas e exceções civis preservam a âncora', () => {
    const rule = { ...daily, type: 'weekly', weekdays: [1, 3, 5],
        pauses: [span(wed, fri)], exclude: [week.start], include: ['2028-03-04'] };
    assert.deepStrictEqual(dates(generateOccurrences(rule, week)), [fri, '2028-03-04']);
    assert.deepStrictEqual(slots({ ...goal, pauses: [week] }), []);
    assert.throws(() => chooseSlot({ ...goal, pauses: [span(wed, fri)] }, wed), RangeError);
});
test('R2 — cota ajustada na sexta, domingo pausado, próxima semana normal', () => {
    const rule = { ...goal, start: fri, firstWeek: 'immediate', initialQuota: 2, dailyLimit: 1,
        pauses: [span('2028-03-05', week.end)] };
    assert.equal(slots(rule).length, 2);
    assert.equal(slots(rule, span(week.end, '2028-03-13')).length, 3);
});

test('R5 — viagem na próxima fronteira informada, domingo preservado', () => {
    const instant = new Date('2028-03-06T01:00:00Z');
    const localDay = timeZone => new Intl.DateTimeFormat('en-CA', { timeZone,
        day: '2-digit', month: '2-digit', year: 'numeric' }).format(instant);
    assert.equal(localDay('America/Sao_Paulo'), '2028-03-05');
    assert.equal(localDay('Europe/Lisbon'), '2028-03-06');
    const before = { ...daily, zone: 'America/Sao_Paulo' };
    const travel = { ...before, changes: [{ from: week.end, version: 'trip', zone: 'Europe/Lisbon' }] };
    const sunday = generateOccurrences(before, week).occurrences.at(-1);
    const [old, next] = generateOccurrences(travel, span('2028-03-05', '2028-03-07')).occurrences;
    assert.deepStrictEqual(old, sunday);
    assert.equal(new Set([sunday.id]).has(old.id), true);
    assert.equal(next.zone, 'Europe/Lisbon');
    assert.equal(slots({ ...travel, type: 'goal', quota: 3 }, span(week.end, '2028-03-13')).length, 3);
});
test('transição para horário de verão não pula datas civis', () => {
    const rule = { ...daily, zone: 'America/New_York' };
    assert.deepStrictEqual(dates(generateOccurrences(rule, span('2028-03-11', '2028-03-14'))),
        ['2028-03-11', '2028-03-12', '2028-03-13']);
});
test('troca prospectiva de diária para semanal e vigências inválidas', () => {
    const change = { from: wed, version: 'w', type: 'weekly', weekdays: [5] };
    const updated = { ...daily, changes: [change] };
    assert.deepStrictEqual(dates(generateOccurrences(updated, week)), [week.start, '2028-02-29', fri]);
    assert.throws(() => generateOccurrences({ ...daily, changes: [change, change] }, week), RangeError);
    assert.throws(() => generateOccurrences({ ...daily, changes: [{ ...change, weekdays: [9] }] }, week), RangeError);
});

test('pausa introduzida por versão só afeta a vigência nova', () => {
    const changes = [{ from: wed, version: 'pause', pauses: [span(week.start, fri)] }];
    assert.deepStrictEqual(dates(generateOccurrences({ ...daily, changes }, span(week.start, fri))),
        [week.start, '2028-02-29']);
    assert.throws(() => chooseSlot({ ...goal, changes }, wed), RangeError);
});
test('antecipação exige conflito e o limite conta vagas atribuídas', () => {
    const id = slots(reserved)[1].id;
    assert.throws(() => chooseSlot(reserved, wed, { kind: 'advance', id }), RangeError);
    const limited = { ...goal, dailyLimit: 1, reservations: [{ date: wed, position: 1 }] };
    const first = chooseSlot(limited, wed);
    const next = chooseSlot(limited, wed, undefined, [first.id]);
    assert.deepStrictEqual(next, { kind: 'choice', advance: [], extra: true });
});
test('cota impossível pede ajuste e reserva na semana adiada não some silenciosamente', () => {
    const rule = { ...goal, start: fri, firstWeek: 'immediate', dailyLimit: 1, pauses: [span('2028-03-05', week.end)] };
    assert.throws(() => slots(rule), RangeError);
    assert.throws(() => slots({ ...goal, start: wed, reservations: [{ date: fri, position: 1 }] }), RangeError);
});
test('M3 — escolher e cancelar uma de duas reservas sem mover a outra', () => {
    const both = { ...goal, dailyLimit: 2, reservations: [
        { date: wed, position: 1 }, { date: wed, position: 2 }
    ] };
    const [a, b] = slots(both);
    assert.deepStrictEqual(chooseSlot(both, wed), { kind: 'choice', reserved: [a.id, b.id] });
    assert.equal(chooseSlot(both, wed, { kind: 'reserved', id: b.id }).id, b.id);
    const after = slots({ ...both, reservations: both.reservations.slice(1) });
    assert.equal(after[0].date, null);
    assert.deepStrictEqual(after[1], b);
});

test('R3 — vaga antiga selecionada por identidade preserva a nova cota', () => {
    const old = slots(goal)[0];
    const current = slots(goal, span(week.end, '2028-03-13'));
    assert.equal(current.length, 3);
    assert.ok(current.every(slot => slot.id !== old.id));
    assert.equal(chooseSlot(goal, week.end, undefined, [old.id]).id, current[0].id);
});
test('não aceitar edição que troque a família da regra ou redefina a identidade', () => {
    for (const fields of [{ type: 'goal', quota: 3 }, { id: 'other' }, { start: wed }]) {
        const changes = [{ from: wed, version: 'v2', ...fields }];
        assert.throws(() => generateOccurrences({ ...daily, changes }, week), RangeError);
    }
});

test('ajuste da primeira semana não restringe uma redução de cota posterior', () => {
    const rule = { ...goal, start: wed, firstWeek: 'immediate', initialQuota: 2,
        changes: [{ from: week.end, version: 'v2', quota: 1 }] };
    assert.equal(slots(rule).length, 2);
    assert.equal(slots(rule, span(week.end, '2028-03-13')).length, 1);
});
test('cota integral incompatível com o limite diário pede ajuste', () => {
    assert.throws(() => slots({ ...goal, quota: 8, dailyLimit: 1 }), RangeError);
});
