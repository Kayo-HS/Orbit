import { generateOccurrences } from '../domain/recurrence.js';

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

export function describeOccurrence(plan, events) {
    const corrected = new Set(events.filter(event => event.type === 'correct')
        .map(event => event.targetSequence));
    const valid = events.filter(event => event.type !== 'correct' && !corrected.has(event.sequence));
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
