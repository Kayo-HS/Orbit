function civil(value) {
    if (typeof value !== 'string') throw new TypeError('Data obrigatória');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value))
        || new Date(value).toISOString().slice(0, 10) !== value) throw new RangeError('Data civil inválida');
}

function integer(value, min, max = Number.MAX_SAFE_INTEGER) {
    if (typeof value !== 'number') throw new TypeError('Número obrigatório');
    if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError('Fora da faixa');
}

function validate(rule, interval) {
    for (const date of [rule.start, interval.start, interval.end]) civil(date);
    if (interval.end < interval.start) throw new RangeError('Intervalo invertido');
    validateVersion(rule);
    if (rule.initialQuota !== undefined) integer(rule.initialQuota, 1, rule.quota);
    let previous = rule.start;
    let active = rule;
    for (const change of rule.changes ?? []) {
        civil(change.from);
        if (change.from <= previous || !change.version) throw new RangeError('Vigência');
        if (change.id !== undefined || change.start !== undefined || change.changes !== undefined
            || (change.type !== undefined && (change.type === 'goal') !== (rule.type === 'goal'))) {
            throw new RangeError('Mudança de identidade ou família');
        }
        previous = change.from;
        active = { ...active, ...change, changes: [] };
        validateVersion(active);
    }
}

function validateVersion(rule) {
    if (typeof rule.id !== 'string' || !rule.id || typeof rule.type !== 'string') throw new TypeError('Regra');
    if (!['daily', 'once', 'weekly', 'monthly', 'interval', 'goal'].includes(rule.type)) throw new RangeError('Tipo');
    for (const pause of rule.pauses ?? []) {
        civil(pause.start);
        civil(pause.end);
        if (pause.end <= pause.start) throw new RangeError('Pausa');
    }
    for (const date of [...(rule.include ?? []), ...(rule.exclude ?? [])]) civil(date);
    if (rule.leaves !== undefined && (!Array.isArray(rule.leaves)
            || new Set(rule.leaves).size !== rule.leaves.length
            || rule.leaves.some(id => typeof id !== 'string' || !id))) throw new RangeError('Folhas');
    if (rule.type === 'goal') {
        integer(rule.quota, 1);
        if (rule.dailyLimit !== undefined) integer(rule.dailyLimit, 1);
        for (const reservation of rule.reservations ?? []) {
            civil(reservation.date);
            integer(reservation.position, 1);
            if (reservation.date < rule.start) throw new RangeError('Reserva anterior ao início');
        }
        if (rule.weekStart !== undefined) integer(rule.weekStart, 0, 6);
        if (rule.firstWeek !== undefined && !['next', 'immediate'].includes(rule.firstWeek)) {
            throw new RangeError('Primeira semana');
        }
    }
    if (rule.type === 'interval') integer(rule.step, 1);
    if (rule.type === 'weekly') {
        if (!Array.isArray(rule.weekdays)) throw new TypeError('Dias');
        if (!rule.weekdays.length) throw new RangeError('Semana vazia');
        for (const day of rule.weekdays) integer(day, 0, 6);
    }
    if (rule.missing !== undefined && !['skip', 'last'].includes(rule.missing)) throw new RangeError('Política mensal');
}

function matches(rule, date, cursor) {
    switch (rule.type) {
        case 'once': return date === rule.start;
        case 'weekly': return rule.weekdays.includes(cursor.getUTCDay());
        case 'interval': {
            // Distância entre rótulos civis em UTC, independente do fuso da máquina.
            const days = (cursor.getTime() - Date.parse(rule.start)) / 86400000;
            return days % rule.step === 0;
        }
        case 'monthly': {
            const anchor = Number(rule.start.slice(8));
            if (cursor.getUTCDate() === anchor) return true;
            const next = new Date(cursor);
            next.setUTCDate(next.getUTCDate() + 1);
            return rule.missing === 'last' && cursor.getUTCDate() < anchor && next.getUTCDate() === 1;
        }
        case 'daily': return true;
    }
}

function shift(date, offset) {
    const cursor = new Date(date);
    cursor.setUTCDate(cursor.getUTCDate() + offset);
    return cursor.toISOString().slice(0, 10);
}

function effective(rule, date) {
    let current = rule;
    for (const change of rule.changes ?? []) {
        if (change.from > date) break;
        current = { ...current, ...change };
    }
    return current;
}

function excluded(rule, date) {
    return rule.exclude?.includes(date) || rule.pauses?.some(p => p.start <= date && date < p.end);
}

function weeklySlots(rule, start, end) {
    const slots = [];
    if (start >= end) return slots;
    const offset = (new Date(start).getUTCDay() - (rule.weekStart ?? 1) + 7) % 7;
    const first = new Date(start);
    first.setUTCDate(first.getUTCDate() - offset);
    const stop = Date.parse(end);
    for (; first.getTime() < stop; first.setUTCDate(first.getUTCDate() + 7)) {
        const week = first.toISOString().split('T')[0];
        if (week < rule.start && rule.firstWeek !== 'immediate') {
            if (rule.reservations?.some(r => r.date < shift(week, 7))) throw new RangeError('Semana adiada');
            continue;
        }
        const current = effective(rule, week);
        const eligible = Array.from({ length: 7 }, (_, i) => shift(week, i))
            .filter(date => date >= rule.start && !excluded(effective(rule, date), date));
        const initial = week < rule.start && rule.initialQuota !== undefined;
        const quota = initial ? rule.initialQuota : current.quota;
        const reservations = new Map();
        const counts = new Map();
        for (const { date, position } of rule.reservations ?? []) {
            const delta = (Date.parse(date) - first.getTime()) / 86400000;
            if (delta < 0 || delta >= 7) continue;
            const count = (counts.get(date) ?? 0) + 1;
            if (!eligible.includes(date) || position > quota || reservations.has(position) || (rule.dailyLimit !== undefined && count > rule.dailyLimit)) {
                throw new RangeError('Reserva incompatível');
            }
            reservations.set(position, date);
            counts.set(date, count);
        }
        if (!eligible.length) continue;
        if (rule.dailyLimit !== undefined && quota > eligible.length * rule.dailyLimit) {
            throw new RangeError('Ajuste a cota semanal');
        }
        for (let position = 1; position <= quota; position++) {
            const id = JSON.stringify([rule.id, current.version, week, position]);
            slots.push({ id, week, position, date: reservations.get(position) ?? null });
        }
    }
    return slots;
}

export function generateOccurrences(rule, interval) {
    validate(rule, interval);
    const occurrences = [];
    const start = rule.start > interval.start ? rule.start : interval.start;
    if (rule.type === 'goal') return { occurrences, slots: weeklySlots(rule, start, interval.end) };
    const cursor = new Date(start);
    const stop = Date.parse(interval.end);
    while (cursor.getTime() < stop) {
        const date = cursor.toISOString().slice(0, 10);
        const current = effective(rule, date);
        if (!excluded(current, date) && (current.include?.includes(date) || matches(current, date, cursor))) {
            for (const leaf of current.leaves ?? [rule.id]) {
                const id = JSON.stringify([rule.id, current.version, leaf, date]);
                occurrences.push({ id, date, leaf, zone: current.zone ?? null });
            }
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return { occurrences, slots: [] };
}

export function chooseSlot(rule, date, action = { kind: 'select' }, completedIds = []) {
    civil(date);
    if (rule.type !== 'goal' || date < rule.start) throw new RangeError('Meta indisponível');
    const { slots } = generateOccurrences(rule, { start: date, end: shift(date, 1) });
    if (excluded(effective(rule, date), date)) throw new RangeError('Dia indisponível');
    const { kind, id } = action;
    if (['wait', 'cancel', 'extra'].includes(kind)) return { kind, slots };
    const available = slots.filter(slot => !completedIds.includes(slot.id));
    const booked = available.filter(slot => slot.date === date);
    const free = available.find(slot => slot.date === null);
    const advance = available.filter(slot => slot.date > date).map(slot => slot.id);
    if (kind === 'select' && booked.length === 1) return { kind: 'reserved', id: booked[0].id, slots };
    if (kind === 'reserved' && booked.some(slot => slot.id === id)) return { kind, id, slots };
    if (kind === 'select' && booked.length > 1) return { kind: 'choice', reserved: booked.map(s => s.id) };
    const limit = rule.dailyLimit !== undefined && slots.filter(slot => slot.date === date).length >= rule.dailyLimit;
    if (kind === 'select' && (!free || limit)) return { kind: 'choice', advance: limit ? [] : advance, extra: true };
    if (kind !== 'select' && (kind !== 'advance' || free || booked.length || limit || !advance.includes(id))) {
        throw new RangeError('Escolha inválida');
    }
    const target = kind === 'select' ? free.id : id;
    return {
        kind: kind === 'select' ? 'free' : kind,
        id: target,
        slots: slots.map(slot => slot.id === target ? { ...slot, date } : slot)
    };
}
