import { createHash } from 'node:crypto';
import { dayInterval, planningRule, profile, requireText, validateDay } from '../../application/habits.js';

export function digest(value) {
    return createHash('sha256').update(value).digest('hex');
}

export function catalog(db) {
    return db.prepare(`
        SELECT h.id, h.title, p.settings, p.pauses FROM habits h
        LEFT JOIN habit_profiles p ON p.habit_id = h.id ORDER BY h.rowid
    `).all().map(({ id, title, settings, pauses }) => {
        const versions = db.prepare('SELECT rule FROM versions WHERE habit_id = ? ORDER BY starts_on')
            .all(id).map(row => JSON.parse(row.rule));
        const breaks = JSON.parse(pauses ?? '[]');
        const archived = breaks.at(-1)?.end === null;
        return {
            id, title, archived, versions, breaks, rule: versions.at(-1),
            ...profile(JSON.parse(settings ?? '{}'))
        };
    });
}

export function effectiveRule(habit, day) {
    if (habit.breaks.some(pause => day >= pause.start && (!pause.end || day < pause.end))) return;
    const rule = habit.versions.findLast(version => version.start <= day);
    if (rule && (!rule.end || day <= rule.end)) return rule;
}

function erase(db, id) {
    // Cada operação pertence a uma intenção. Uma reconstrução pode ter criado
    // ocorrências de outros hábitos, que não pertencem à intenção removida.
    const revisions = db.prepare(`
        SELECT revision, request_key FROM operations
        WHERE json_extract(request, '$.id') = ? OR json_extract(request, '$.rule.id') = ?
           OR revision IN (
               SELECT e.revision FROM events e JOIN occurrences o ON e.occurrence_id = o.id
               WHERE o.habit_id = ?
           )
    `).all(id, id, id);
    const redact = db.prepare(`
        UPDATE operations SET request_key = ?, request = '{}', result = '{}' WHERE revision = ?
    `);
    for (const row of revisions) {
        redact.run('retired:' + digest(row.request_key), row.revision);
    }
    db.prepare('DELETE FROM events WHERE occurrence_id IN (SELECT id FROM occurrences WHERE habit_id = ?)').run(id);
    db.prepare('DELETE FROM occurrences WHERE habit_id = ?').run(id);
    db.prepare('DELETE FROM versions WHERE habit_id = ?').run(id);
    db.prepare('DELETE FROM habit_profiles WHERE habit_id = ?').run(id);
    db.prepare('DELETE FROM habits WHERE id = ?').run(id);
    db.prepare('INSERT INTO retired_ids VALUES (?)').run(digest(id));
}

function revise(db, habit, input) {
    const { id, start, today } = input;
    const title = input.title ?? habit.title;
    requireText(title);
    db.prepare('UPDATE habits SET title = ? WHERE id = ?').run(title.trim(), id);
    const settings = profile(input, habit);
    db.prepare('UPDATE habit_profiles SET settings = ? WHERE habit_id = ?').run(JSON.stringify(settings), id);
    if (!input.rule) return;
    validateDay(start);
    if (start <= today || start <= habit.rule.start) throw new RangeError('Vigência inválida');
    const rule = planningRule(input, habit.rule.version + 1);
    const recorded = db.prepare(`
        SELECT 1 FROM occurrences o JOIN events e ON o.id = e.occurrence_id
        WHERE o.habit_id = ? AND o.planned_day >= ?
    `).get(id, start);
    if (recorded) throw Object.assign(new Error('Há histórico futuro'), { code: 'state_conflict' });
    db.prepare('DELETE FROM occurrences WHERE habit_id = ? AND planned_day >= ?').run(id, start);
    db.prepare('INSERT INTO versions VALUES (?, ?, ?, ?)').run(id, rule.version, start, JSON.stringify(rule));
    return rule;
}

export function manage(db, type, input) {
    const { id, today } = input;
    validateDay(today);
    const habit = catalog(db).find(row => row.id === id);
    if (!habit) throw Object.assign(new Error('Hábito inexistente'), { code: 'not_found' });
    if (type === 'delete') {
        if (input.confirmed !== true) throw new RangeError('Confirmação necessária');
        erase(db, id);
        return;
    }
    if (type === 'edit') return revise(db, habit, input);
    if (habit.archived === (type === 'archive')) {
        throw Object.assign(new Error('Estado já alterado'), { code: 'state_conflict' });
    }
    const pauses = habit.breaks;
    if (type === 'archive') {
        pauses.push({ start: dayInterval(today).end, end: null });
    } else if (today <= pauses.at(-1).start) {
        pauses.pop();
    } else {
        pauses.at(-1).end = today;
    }
    db.prepare('UPDATE habit_profiles SET pauses = ? WHERE habit_id = ?').run(JSON.stringify(pauses), id);
}
