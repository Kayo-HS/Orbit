import { generateOccurrences } from '../domain/recurrence.js';
import { requireText, dayInterval } from './habits.js';

export { chooseSlot as chooseSession } from '../domain/recurrence.js';

export function weekSlots(rule, day) {
    return generateOccurrences(rule, dayInterval(day)).slots;
}

export function goalRule(input) {
    const {
        id, start, quota, initialQuota, dailyLimit,
        firstWeek = 'next', weekStart = 1, reservations = []
    } = input;
    requireText(id);
    if (!Array.isArray(reservations)) throw new TypeError('Reservas inválidas');
    const rule = {
        id, start, type: 'goal', version: 1, quota, initialQuota, dailyLimit, firstWeek, weekStart,
        reservations: reservations.map(({ date, position }) => ({ date, position }))
    };
    const days = new Set([start, ...rule.reservations.map(item => item.date)]);
    for (const day of days) weekSlots(rule, day);
    return rule;
}

export function normalizeAction(action = { kind: 'select' }) {
    const { kind, id } = action;
    if (kind === 'reserved' || kind === 'advance') {
        requireText(id);
        return { kind, id };
    }
    if (!['select', 'cancel', 'wait', 'extra'].includes(kind) || id !== undefined) {
        throw new RangeError('Escolha inválida');
    }
    return { kind };
}
