import { Worker } from 'node:worker_threads';
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDailyProgress } from '../../src/domain/dailyProgress.js';

test('T06 — uma obrigação cumprida entre quatro representa 25% de progresso parcial', () => {
    const input = {
        planned: 4,
        completed: 1,
        bonus: 0,
        activity: 1,
        coverage: 'known',
        isFuture: false
    };

    const result = calculateDailyProgress(input);

    assert.deepStrictEqual(result, { progress: 0.25, status: 'partial' });
});

function day(planned, completed, bonus, activity) {
    return { planned, completed, bonus, activity, coverage: 'known', isFuture: false };
}

function check(input, progress, status) {
    assert.deepStrictEqual(calculateDailyProgress(input), { progress, status });
}

test('T06 — uma entre cinco', () => {
    check(day(5, 1, 0, 1), 0.2, 'partial');
});

test('T05 — plano sem crédito', () => {
    check(day(3, 0, 0, 0), 0, 'empty');
});

test('T05 — extra sem crédito', () => {
    check(day(3, 0, 1, 1), 0, 'empty');
});

test('T09 — conclusão', () => {
    check(day(1, 1, 0, 1), 1, 'complete');
});

test('T09 — reconclusão', () => {
    check(day(4, 4, 0, 5), 1, 'complete');
});

test('T08 — extras não cobrem pendências', () => {
    check(day(4, 3, 2, 5), 0.75, 'partial');
});

test('T10 B1 — reabrir, reconcluir e corrigir a extra', () => {
    check(day(4, 4, 1, 5), 1, 'golden');
    check(day(4, 4, 1, 5), 1, 'golden');
    check(day(4, 4, 1, 6), 1, 'golden');
    check(day(4, 4, 0, 5), 1, 'complete');
});

test('T07 — ocultação preserva o plano e vaga livre soma plano e crédito', () => {
    check(day(4, 2, 0, 2), 0.5, 'partial');
    check(day(5, 3, 0, 3), 0.6, 'partial');
});

test('T03 — descanso', () => {
    check(day(0, 0, 0, 0), null, 'rest');
});

test('T04 — descanso ativo com ou sem bônus', () => {
    check(day(0, 0, 0, 1), null, 'active_rest');
    check(day(0, 0, 2, 2), null, 'active_rest');
});

const unknown = { coverage: 'unknown', isFuture: false };

test('T01 — lacuna com ou sem totais', () => {
    check(unknown, null, 'unknown');
    check({ ...day(0, 0, 0, 0), ...unknown }, null, 'unknown');
    check({ ...unknown, planned: 3 }, null, 'unknown');
});

test('T02 — futuro precede lacuna e previsão', () => {
    check({ ...unknown, isFuture: true }, null, 'future');
    check({ ...day(3, 0, 0, 0), isFuture: true }, null, 'future');
});

test('T13 B2 — dezembro e janeiro por data efetiva', () => {
    check(day(1, 1, 0, 1), 1, 'complete');
    check(day(0, 0, 0, 0), null, 'rest');
    check(day(1, 0, 0, 0), 0, 'empty');
    check(day(0, 0, 0, 1), null, 'active_rest');
});

const valid = day(3, 1, 0, 1);
const counters = ['planned', 'completed', 'bonus', 'activity'];

test('E01 — argumento simples e campos próprios obrigatórios', () => {
    assert.throws(() => calculateDailyProgress(), TypeError);
    for (const input of [null, Object.assign([], valid), 1, 'dia', true, Object.assign(new Date(), valid)]) {
        assert.throws(() => calculateDailyProgress(input), TypeError);
    }
    for (const key of Object.keys(valid)) {
        const { [key]: value, ...rest } = valid;
        const inherited = Object.assign(Object.create({ [key]: value }), rest);
        for (const input of [rest, inherited]) {
            assert.throws(() => calculateDailyProgress(input), TypeError, key);
        }
    }
});

test('E02 — tipos antes de faixas, inclusive opcionais', () => {
    for (const key of counters) {
        for (const value of ['1', true, 1n, null, undefined]) {
            for (const base of [valid, unknown, { ...unknown, isFuture: true }]) {
                assert.throws(() => calculateDailyProgress({ ...base, [key]: value }), TypeError, key);
            }
        }
    }
    for (const fields of [{ isFuture: 1 }, { coverage: false }, { planned: -1, activity: undefined }]) {
        assert.throws(() => calculateDailyProgress({ ...valid, ...fields }), TypeError);
    }
});

const M = Number.MAX_SAFE_INTEGER;

test('E03 — faixas e vocabulário de cobertura', () => {
    for (const key of counters) {
        for (const value of [-1, 0.5, NaN, Infinity, -Infinity, M + 1]) {
            for (const base of [valid, unknown]) {
                assert.throws(() => calculateDailyProgress({ ...base, [key]: value }), RangeError, key);
            }
        }
    }
    assert.throws(() => calculateDailyProgress({ ...valid, coverage: 'partial' }), RangeError);
});

test('E04 — plano, créditos e extras exigem atividades compatíveis', () => {
    for (const input of [
        day(0, 1, 0, 1), day(2, 3, 0, 3), day(2, 2, 0, 1),
        day(0, 0, 2, 1), day(2, 1, 1, 1), day(M, M, 1, M), day(3, 3, 0, 2)
    ]) {
        assert.throws(() => calculateDailyProgress(input), RangeError);
    }
});

test('E05 — validar antes de classificar futuro e lacuna', () => {
    for (const key of ['completed', 'bonus', 'activity']) {
        assert.throws(() => calculateDailyProgress({ ...unknown, isFuture: true, [key]: 1 }), RangeError);
    }
    for (const fields of [
        { planned: 0, completed: 1 }, { completed: M, bonus: 1 },
        { activity: 0, completed: 1 }, { activity: 0, bonus: 1 },
        { completed: 1, bonus: 1, activity: 1 }
    ]) {
        assert.throws(() => calculateDailyProgress({ ...unknown, ...fields }), RangeError);
    }
    check({ ...unknown, completed: M - 1, bonus: 1 }, null, 'unknown');
});

test('T11 — frações nativas perto dos limites', () => {
    check(day(3, 1, 0, 1), 1 / 3, 'partial');
    check(day(999, 998, 0, 998), 998 / 999, 'partial');
    check(day(M, M - 1, 1, M), (M - 1) / M, 'partial');
});

test('T12 — máximos e zero positivo', () => {
    check(day(M, M, 0, M), 1, 'complete');
    check(day(0, 0, M, M), null, 'active_rest');
    check(day(1, -0, 0, 0), 0, 'empty');
});

test('Q01 — entradas congeladas intactas, metadados ignorados', () => {
    for (const extra of [{}, { note: 'teste' }]) {
        const good = Object.freeze({ ...day(4, 3, 2, 5), ...extra });
        const bad = Object.freeze({ ...day(2, 1, 1, 1), ...extra });
        const before = [{ ...good }, { ...bad }];
        check(good, 0.75, 'partial');
        assert.throws(() => calculateDailyProgress(bad), RangeError);
        assert.deepStrictEqual([good, bad], before);
    }
});

test('Q02 — saídas independentes entre dias', () => {
    const input = day(4, 4, 1, 5);
    const first = calculateDailyProgress(input);
    assert.deepStrictEqual(first, { progress: 1, status: 'golden' });
    first.status = 'alterado';
    check(day(0, 0, 0, 0), null, 'rest');
    const next = calculateDailyProgress({ ...input });
    assert.notStrictEqual(first, next);
    assert.deepStrictEqual(next, { progress: 1, status: 'golden' });
});

test('Q03 — observar ambiente em worker isolado no sucesso e no erro', { timeout: 5000 }, async () => {
    const moduleURL = new URL('../../src/domain/dailyProgress.js', import.meta.url);
    const script = `
        import fs from 'node:fs';
        import { mock } from 'node:test';
        import { calculateDailyProgress } from '${moduleURL}';
        const calls = [];
        const observe = (object, key) => mock.method(object, key, function () {
            calls.push(key);
        });
        let rejected = false;
        try {
            observe(globalThis, 'Date');
            observe(Date, 'now');
            observe(performance, 'now');
            observe(Math, 'random');
            for (const key of ['log', 'info', 'debug', 'warn', 'error']) observe(console, key);
            for (const key of ['readFile', 'writeFile', 'appendFile']) {
                observe(fs, key);
                observe(fs, key + 'Sync');
                observe(fs.promises, key);
            }
            observe(process.stdout, 'write');
            observe(process.stderr, 'write');
            observe(globalThis, 'fetch');
            calculateDailyProgress(${JSON.stringify(valid)});
            try {
                calculateDailyProgress(${JSON.stringify(day(0, 1, 0, 1))});
            } catch (error) {
                rejected = error instanceof RangeError;
            }
        } finally {
            mock.restoreAll();
        }
        if (!rejected || calls.length) throw new Error('Observações ' + calls.join(','));
    `;
    const worker = new Worker(new URL('data:text/javascript,' + encodeURIComponent(script)));
    const code = await new Promise((resolve, reject) => {
        worker.once('error', reject);
        worker.once('exit', resolve);
    });
    assert.equal(code, 0);
});
