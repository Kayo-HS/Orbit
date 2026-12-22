import { calculateDailyProgress } from '../domain/dailyProgress.js';
import { validateDay } from './habits.js';

export function localToday(now = new Date()) {
    const year = String(now.getFullYear()).padStart(4, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function readDay(store, day, today) {
    validateDay(day);
    validateDay(today);
    return withProgress(store.snapshot(day, today), today);
}

export function readYear(store, year, today) {
    validateDay(today);
    if (!/^\d{4}$/.test(String(year)) || Number(year) > 9998) throw new RangeError('Ano inválido');
    const nextYear = String(Number(year) + 1).padStart(4, '0');
    const snapshot = store.range(year + '-01-01', nextYear + '-01-01', today);
    return { ...snapshot, year: Number(year), days: snapshot.days.map(day => withProgress(day, today)) };
}

function withProgress(snapshot, today) {
    const { day } = snapshot;
    // Uma troca de fuso pode deixar eventos já gravados em um dia agora futuro.
    // Preservamos esses fatos na resposta e calculamos apenas a previsão neutra.
    const input = day > today
        ? { coverage: snapshot.totals.coverage, isFuture: true }
        : { ...snapshot.totals, isFuture: false };
    return { ...snapshot, ...calculateDailyProgress(input) };
}
