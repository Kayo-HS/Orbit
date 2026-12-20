function validate(input) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)
        || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) {
        throw new TypeError('Esperado objeto simples');
    }
    if (!Object.hasOwn(input, 'coverage') || !Object.hasOwn(input, 'isFuture')) {
        throw new TypeError('Controles obrigatórios');
    }
    if (typeof input.coverage !== 'string' || typeof input.isFuture !== 'boolean') throw new TypeError('Controles inválidos');
    const required = input.coverage === 'known' && !input.isFuture;
    const counters = ['planned', 'completed', 'bonus', 'activity'];
    for (const key of counters) {
        if (Object.hasOwn(input, key) ? typeof input[key] !== 'number' : required) throw new TypeError(key);
    }
    if (!['known', 'unknown'].includes(input.coverage)) throw new RangeError('Cobertura');
    for (const key of counters) {
        if (Object.hasOwn(input, key) && (!Number.isSafeInteger(input[key]) || input[key] < 0)) {
            throw new RangeError(key);
        }
    }
    const { completed, planned, bonus, activity } = input;
    const limit = activity ?? Number.MAX_SAFE_INTEGER;
    if ((planned !== undefined && completed !== undefined && completed > planned)
        || (completed !== undefined && completed > limit)
        || (bonus !== undefined && bonus > limit)
        || (completed !== undefined && bonus !== undefined && bonus > limit - completed)) {
        throw new RangeError('Totais incompatíveis');
    }
    if (input.isFuture && [completed, bonus, activity].some(n => n !== undefined && n > 0)) {
        throw new RangeError('Eventos futuros');
    }
}

export function calculateDailyProgress(input) {
    validate(input);
    const { completed, planned, bonus, activity } = input;
    if (input.isFuture) return { progress: null, status: 'future' };
    if (input.coverage === 'unknown') return { progress: null, status: 'unknown' };
    if (planned === 0) {
        return { progress: null, status: activity > 0 ? 'active_rest' : 'rest' };
    }
    if (completed === 0) return { progress: 0, status: 'empty' };

    const progress = completed / planned;
    if (completed < planned) return { progress, status: 'partial' };
    return { progress, status: bonus > 0 ? 'golden' : 'complete' };
}
