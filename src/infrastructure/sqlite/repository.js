import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { chooseSession, goalRule, normalizeAction, weekSlots } from '../../application/weekly.js';
import {
    dailyOccurrence,
    registration,
    describeOccurrence,
    firstPlan,
    nextSequence,
    normalizeInstant,
    requireText,
    validateDay
} from '../../application/habits.js';

const busyTimeoutMs = 2000;
const applicationId = 0x4f524254; // ORBT, como na primeira migração.
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

function matchesRequest(saved, request) {
    if (saved === JSON.stringify(request)) return true;

    // O formato anterior só documentava a data de início.
    const { type, id, title, requestedStart, today, retroactive } = request;
    if (type !== 'create' || retroactive || requestedStart !== today) return false;
    return saved === JSON.stringify({ type, id, title, start: today });
}

function readDailyRule(row) {
    const rule = JSON.parse(row.rule);
    if (rule?.type !== 'daily' || rule.version !== 1 || row.version !== 1
        || rule.id !== row.habit_id || rule.start !== row.starts_on
        || Object.keys(rule).some(field => !['id', 'start', 'type', 'version'].includes(field))) {
        throw new Error('Reconstrução limitada à primeira versão diária');
    }
    return rule;
}

function migrateVersionOne(db) {
    // Manter as tabelas antigas acessíveis até conferir a cópia na mesma transação.
    db.exec(`
        ALTER TABLE occurrences RENAME TO occurrences_v1;
        ALTER TABLE events RENAME TO events_v1;
        DROP INDEX activity_by_day;
        DROP INDEX plan_by_day;
    `);
    db.exec(schema);
    db.exec(`
        INSERT INTO occurrences(id, habit_id, version, planned_day)
        SELECT id, habit_id, version, planned_day FROM occurrences_v1;
        INSERT INTO events(id, revision, occurrence_id, sequence, type, effective_day, instant_utc)
        SELECT id, revision, occurrence_id, sequence, type, effective_day, instant_utc FROM events_v1;
        DROP TABLE events_v1;
        DROP TABLE occurrences_v1;
    `);
    if (db.prepare('PRAGMA foreign_key_check').get()
        || db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') {
        throw new Error('Migração inconsistente');
    }
}

export function openStore(path) {
    const db = new DatabaseSync(path, { timeout: busyTimeoutMs });

    function transaction(work) {
        db.exec('BEGIN IMMEDIATE');
        try {
            const result = work();
            db.exec('COMMIT');
            return result;
        } catch (error) {
            if (db.isTransaction) db.exec('ROLLBACK');
            throw error;
        }
    }

    try {
        db.exec('PRAGMA foreign_keys = ON');
        transaction(() => {
            const version = db.prepare('PRAGMA user_version').get().user_version;
            const application = db.prepare('PRAGMA application_id').get().application_id;
            if (version === 2 && application === applicationId) return;
            if (version === 1 && application === applicationId) return migrateVersionOne(db);
            const populated = db.prepare('SELECT 1 FROM sqlite_schema LIMIT 1').get();
            if (version || application || populated) throw new Error('Versão de esquema incompatível');
            db.exec(schema);
        });
    } catch (error) {
        db.close();
        throw error;
    }

    function read(occurrenceId) {
        const row = db.prepare(`
            SELECT h.id AS habitId, h.title, o.version, o.planned_day AS plannedDay, o.kind
            FROM occurrences o JOIN habits h ON h.id = o.habit_id
            WHERE o.id = ?
        `).get(occurrenceId);
        if (!row) return null;
        const events = db.prepare(`
            SELECT sequence, type, effective_day AS day, instant_utc AS instant, target_sequence AS targetSequence
            FROM events WHERE occurrence_id = ? ORDER BY sequence
        `).all(occurrenceId).map(({ targetSequence, ...event }) =>
            targetSequence === null ? event : { ...event, targetSequence });
        if (row.kind === 'daily') delete row.kind;
        return describeOccurrence({ ...row, occurrenceId }, events);
    }

    function dayTotals(day) {
        validateDay(day);
        const { coverage, planned, completed, activity, bonus } = db.prepare(`
            WITH completions AS (
                SELECT e.occurrence_id FROM events e
                WHERE effective_day = $day AND type = 'complete'
                  AND NOT EXISTS (
                      SELECT 1 FROM events correction
                      WHERE correction.occurrence_id = e.occurrence_id
                        AND correction.target_sequence = e.sequence
                  )
            )
            SELECT (SELECT coverage FROM days WHERE day = $day) AS coverage,
                   count(*) FILTER (WHERE kind <> 'extra') AS planned,
                   count(*) FILTER (WHERE kind <> 'extra' AND id IN (SELECT occurrence_id FROM completions)) AS completed,
                   count(*) FILTER (WHERE kind = 'extra' AND id IN (SELECT occurrence_id FROM completions)) AS bonus,
                   (SELECT count(*) FROM completions) AS activity
            FROM occurrences WHERE planned_day = $day
        `).get({ day });
        if (coverage !== 'known') {
            return activity ? { coverage: 'unknown', activity } : { coverage: 'unknown' };
        }
        return { coverage, planned, completed, activity, bonus };
    }

    function execute(key, request, work) {
        requireText(key);
        return transaction(() => {
            const saved = db.prepare('SELECT request, result FROM operations WHERE request_key = ?').get(key);
            if (!saved) return work();
            if (!matchesRequest(saved.request, request)) throw new Error('Conflito de chave de operação');
            return JSON.parse(saved.result);
        });
    }

    function record(key, request, result) {
        return db.prepare(`
            INSERT INTO operations(request_key, request, result) VALUES (?, ?, ?)
        `).run(key, JSON.stringify(request), JSON.stringify(result)).lastInsertRowid;
    }

    // A versão 1 só grava hábitos diários sem pausas.
    function rebuildDailyPlans(start, today) {
        const rules = db.prepare(`
            SELECT habit_id, version, starts_on, rule FROM versions
            WHERE starts_on <= ? AND json_extract(rule, '$.type') IS NOT 'goal'
        `).all(today).map(readDailyRule);

        const ensureDay = db.prepare(`
            INSERT INTO days(day, coverage) VALUES (?, 'known')
            ON CONFLICT(day) DO UPDATE SET coverage = 'known'
        `);
        const insert = db.prepare(`
            INSERT INTO occurrences(id, habit_id, version, planned_day)
            VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
        `);
        const cursor = new Date(start);
        while (true) {
            const day = cursor.toISOString().slice(0, 10);
            ensureDay.run(day);
            for (const rule of rules) {
                if (rule.start > day) continue;
                const occurrence = dailyOccurrence(rule, day);
                insert.run(occurrence.id, rule.id, rule.version, day);
            }
            if (day === today) break;
            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
    }

    function insertHabit(title, rule) {
        db.prepare('INSERT INTO habits(id, title) VALUES (?, ?)').run(rule.id, title);
        db.prepare(`
            INSERT INTO versions(habit_id, version, starts_on, rule) VALUES (?, ?, ?, ?)
        `).run(rule.id, rule.version, rule.start, JSON.stringify(rule));
    }

    function createHabit(input) {
        const { key, id } = input;
        requireText(id);
        requireText(input.title);
        const title = input.title.trim();
        const dates = registration(input);
        const start = dates.effectiveStart;
        const request = { type: 'create', id, title, ...dates };
        return execute(key, request, () => {
            const { rule, occurrence } = firstPlan({ id, start });
            insertHabit(title, rule);
            if (dates.retroactive) {
                rebuildDailyPlans(start, dates.today);
            } else {
                includeDay(start);
                db.prepare(`
                    INSERT INTO occurrences(id, habit_id, version, planned_day) VALUES (?, ?, ?, ?)
                `).run(occurrence.id, id, rule.version, start);
            }

            // Dias posteriores ainda não incluem a nova rotina.
            db.prepare("UPDATE days SET coverage = 'unknown' WHERE day > ?")
                .run(dates.retroactive ? dates.today : start);
            const result = { occurrenceId: occurrence.id };
            record(key, request, result);
            return result;
        });
    }

    // Reservas já têm data explícita. Só as rotinas diárias podem faltar na consolidação.
    function includeDay(day) {
        db.prepare(`
            INSERT INTO days(day, coverage)
            VALUES ($day, CASE WHEN EXISTS (
                SELECT 1 FROM versions WHERE starts_on < $day AND json_extract(rule, '$.type') = 'daily'
            ) THEN 'unknown' ELSE 'known' END)
            ON CONFLICT(day) DO NOTHING
        `).run({ day });
    }

    function saveSlots(rule, slots) {
        const insert = db.prepare(`
            INSERT INTO occurrences(id, habit_id, version, kind, planned_day, week_start, position)
            VALUES (?, ?, ?, 'slot', ?, ?, ?) ON CONFLICT(id) DO NOTHING
        `);
        for (const slot of slots) {
            if (slot.date) includeDay(slot.date);
            insert.run(slot.id, rule.id, rule.version, slot.date, slot.week, slot.position);
        }
    }

    function createGoal(input) {
        requireText(input.title);
        const title = input.title.trim();
        const rule = goalRule(input);
        const request = { type: 'goal', title, rule };
        return execute(input.key, request, () => {
            insertHabit(title, rule);
            const slots = weekSlots(rule, rule.start);
            includeDay(rule.start);
            saveSlots(rule, slots);
            const reservedDates = new Set(slots.map(slot => slot.date));
            for (const { date } of rule.reservations ?? []) {
                if (reservedDates.has(date)) continue;
                const future = weekSlots(rule, date);
                saveSlots(rule, future);
                for (const slot of future) reservedDates.add(slot.date);
            }
            const result = { slots };
            record(input.key, request, result);
            return result;
        });
    }

    function weeklyState(id, day) {
        requireText(id);
        validateDay(day);
        const row = db.prepare('SELECT rule FROM versions WHERE habit_id = ? AND version = 1').get(id);
        if (!row) throw new RangeError('Meta inexistente');
        const rule = JSON.parse(row.rule);
        if (rule.type !== 'goal') throw new RangeError('Meta semanal obrigatória');
        const forecast = weekSlots(rule, day);
        if (!forecast.length) return { rule, slots: [] };
        const slots = db.prepare(`
            SELECT id, week_start AS week, position, planned_day AS date FROM occurrences
            WHERE habit_id = ? AND version = ? AND week_start = ? ORDER BY position
        `).all(id, rule.version, forecast[0].week).map(slot => ({ ...slot }));
        // As atribuições atuais prevalecem sobre as reservas originais após antecipação.
        if (!slots.length) return { rule, slots: forecast };
        rule.reservations = slots.filter(slot => slot.date).map(({ date, position }) => ({ date, position }));
        return { rule, slots };
    }

    function perform({ key, id, day, instant, action }) {
        const request = {
            type: 'perform', id, day, instant: normalizeInstant(instant), action: normalizeAction(action)
        };
        return execute(key, request, () => {
            const { rule, slots } = weeklyState(id, day);
            const unavailable = slots.filter(slot => {
                const occurrence = read(slot.id);
                if (!occurrence) return false;
                // Reabrir permite reconcluir na data atribuída, sem deslocar seu histórico.
                return occurrence.isCompleted || (slot.date !== day && occurrence.events.length > 0);
            }).map(slot => slot.id);
            const decision = chooseSession(rule, day, request.action, unavailable);
            if (['choice', 'cancel', 'wait'].includes(decision.kind)) return decision;

            includeDay(day);
            let occurrenceId = decision.id;
            if (decision.kind === 'extra') {
                occurrenceId = JSON.stringify(['extra', key]);
                db.prepare(`
                    INSERT INTO occurrences(id, habit_id, version, kind, planned_day)
                    VALUES (?, ?, ?, 'extra', ?)
                `).run(occurrenceId, id, rule.version, day);
            } else {
                saveSlots(rule, slots);
                db.prepare('UPDATE occurrences SET planned_day = ? WHERE id = ?').run(day, occurrenceId);
            }
            return writeEvent(key, request, 'complete', occurrenceId);
        });
    }

    function writeEvent(key, request, type, occurrenceId) {
        const { day, instant, targetSequence } = request;
        const occurrence = read(occurrenceId);
        if (occurrence?.plannedDay === null) throw new RangeError('Escolha uma vaga antes de concluir');
        if (occurrence?.kind === 'slot' && type === 'complete' && day < occurrence.plannedDay) {
            throw new RangeError('Antecipação exige escolha explícita');
        }
        const sequence = nextSequence(occurrence, type, targetSequence);
        const result = { occurrenceId, sequence };
        const revision = record(key, request, result);
        db.prepare(`
            INSERT INTO events(revision, occurrence_id, sequence, type, effective_day, instant_utc, target_sequence)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(revision, occurrenceId, sequence, type, day, instant, targetSequence ?? null);
        return result;
    }

    function append(type, { key, occurrenceId, day, instant, targetSequence }) {
        requireText(occurrenceId);
        validateDay(day);
        instant = normalizeInstant(instant);
        const request = { type, occurrenceId, day, instant };
        if (type === 'correct') request.targetSequence = targetSequence;
        return execute(key, request, () => writeEvent(key, request, type, occurrenceId));
    }

    return {
        createHabit,
        createGoal,
        week: (id, day) => weeklyState(id, day).slots,
        perform,
        correct: input => append('correct', input),
        complete: input => append('complete', input),
        reopen: input => append('reopen', input),
        read,
        dayTotals,
        close: () => db.close()
    };
}
