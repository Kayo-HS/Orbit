import { generateOccurrences } from '../domain/recurrence.js';

export function profile(input, previous = {}) {
    const values = { category: '', color: '#7650ce', icon: '●', time: '' };
    for (const field of Object.keys(values)) {
        const value = input[field] === undefined ? previous[field] ?? values[field] : input[field];
        if (typeof value !== 'string') throw new TypeError(field);
        values[field] = value.trim();
    }
    if (values.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)) throw new RangeError('time');
    if (!/^#[a-f0-9]{6}$/i.test(values.color)) throw new RangeError('color');
    return values;
}

export function planningRule(input, version = 1) {
    requireText(input.id);
    const { effectiveStart: start } = registration(input);
    const options = input.rule === undefined ? { type: 'daily' } : input.rule;
    const rule = { ...options, id: input.id, start, version };
    if (rule.end !== undefined) {
        validateDay(rule.end);
        if (rule.end < start) throw new RangeError('Fim anterior à vigência');
    }
    planForDay(rule, start);
    // Cada reserva pode pertencer a uma semana com cota e disponibilidade distintas.
    for (const reservation of rule.reservations ?? []) {
        if (rule.end && reservation.date > rule.end) throw new RangeError('Reserva fora da vigência');
        planForDay(rule, reservation.date);
    }
    return rule;
}

export function planForDay(rule, day) {
    const interval = dayInterval(day);
    if (rule.end && day > rule.end) return { occurrences: [], slots: [] };
    return generateOccurrences(rule, interval);
}

export function firstPlan({ id, start }) {
    const rule = { id, start, version: 1, type: 'daily' };
    return { rule, occurrence: dailyOccurrence(rule, start) };
}

export function nextSequence(occurrence, type, targetSequence) {
    if (!occurrence) throw new RangeError('Ocorrência inexistente');
    if (type === 'correct') {
        const target = occurrence.events.find(event => event.sequence === targetSequence);
        if (target?.type !== 'complete') throw new RangeError('Conclusão inválida para correção');
        if (occurrence.events.some(event => event.targetSequence === targetSequence)) {
            throw new RangeError('Conclusão já corrigida');
        }
    }
    if (type === 'complete' && occurrence.isCompleted) throw new Error('Ocorrência já concluída');
    if (type === 'reopen' && !occurrence.isCompleted) throw new Error('Ocorrência já pendente');
    return occurrence.events.length + 1;
}

export function validEvents(events) {
    const corrected = new Set(events.filter(event => event.type === 'correct')
        .map(event => event.targetSequence));
    return events.filter(event => event.type !== 'correct' && !corrected.has(event.sequence));
}

export function describeOccurrence(plan, events) {
    const valid = validEvents(events);
    const credited = plan.kind !== 'extra'
        && valid.some(event => event.type === 'complete' && event.day === plan.plannedDay);
    return {
        ...plan,
        events,
        creditDay: credited ? plan.plannedDay : null,
        isCompleted: valid.at(-1)?.type === 'complete'
    };
}

export function requireText(value) {
    if (typeof value !== 'string') throw new TypeError('Texto obrigatório');
    if (!value.trim()) throw new RangeError('Texto vazio');
}

export function validateDay(day) {
    requireText(day);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0, 10) !== day) {
        throw new RangeError('Data civil inválida');
    }
}

export function normalizeInstant(instant) {
    requireText(instant);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(instant)) {
        throw new RangeError('Instante UTC obrigatório');
    }
    const normalized = new Date(instant).toISOString();
    if (normalized.slice(0, 19) !== instant.slice(0, 19)) throw new RangeError('Instante inválido');
    return normalized;
}

export function registration({ today, start = today, retroactive = false, confirmed = false }) {
    validateDay(today);
    validateDay(start);
    if (typeof retroactive !== 'boolean' || typeof confirmed !== 'boolean') {
        throw new TypeError('Opções booleanas obrigatórias');
    }
    if (retroactive !== confirmed || (retroactive && start >= today)) {
        throw new RangeError('Confirme explicitamente um intervalo retroativo válido');
    }
    const effectiveStart = retroactive || start > today ? start : today;
    return { today, requestedStart: start, effectiveStart, retroactive };
}

export function dayInterval(day) {
    validateDay(day);
    const next = new Date(day);
    next.setUTCDate(next.getUTCDate() + 1);
    const end = next.toISOString().slice(0, 10);
    return { start: day, end };
}

export function dailyOccurrence(rule, day) {
    const { occurrences } = generateOccurrences(rule, dayInterval(day));
    if (occurrences.length !== 1) throw new Error('Previsão diária inconsistente');
    return occurrences[0];
}
