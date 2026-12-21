import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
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
            if (version === 1 && application === applicationId) return;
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
            SELECT h.id AS habitId, h.title, o.version, o.planned_day AS plannedDay
            FROM occurrences o JOIN habits h ON h.id = o.habit_id
            WHERE o.id = ?
        `).get(occurrenceId);
        if (!row) return null;
        const events = db.prepare(`
            SELECT sequence, type, effective_day AS day, instant_utc AS instant
            FROM events WHERE occurrence_id = ? ORDER BY sequence
        `).all(occurrenceId).map(event => ({ ...event }));
        return describeOccurrence({ ...row, occurrenceId }, events);
    }

    function dayTotals(day) {
        validateDay(day);
        const { coverage, planned, completed, activity } = db.prepare(`
            WITH completions AS (
                SELECT occurrence_id FROM events WHERE effective_day = $day AND type = 'complete'
            )
            SELECT (SELECT coverage FROM days WHERE day = $day) AS coverage,
                   count(*) AS planned,
                   count(*) FILTER (WHERE id IN (SELECT occurrence_id FROM completions)) AS completed,
                   (SELECT count(*) FROM completions) AS activity
            FROM occurrences WHERE planned_day = $day
        `).get({ day });
        if (coverage !== 'known') {
            return activity ? { coverage: 'unknown', activity } : { coverage: 'unknown' };
        }
        // A primeira entrega só cria obrigações planejadas.
        return { coverage, planned, completed, activity, bonus: 0 };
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
            SELECT habit_id, version, starts_on, rule FROM versions WHERE starts_on <= ?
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
            db.prepare('INSERT INTO habits(id, title) VALUES (?, ?)').run(id, title);
            db.prepare(`
                INSERT INTO versions(habit_id, version, starts_on, rule) VALUES (?, ?, ?, ?)
            `).run(id, rule.version, start, JSON.stringify(rule));
            if (dates.retroactive) {
                rebuildDailyPlans(start, dates.today);
            } else {
                // Criar uma obrigação não consolida as demais rotinas de dias anteriores.
                db.prepare(`
                    INSERT INTO days(day, coverage)
                    VALUES ($day, CASE WHEN EXISTS (
                        SELECT 1 FROM versions WHERE starts_on < $day
                    ) THEN 'unknown' ELSE 'known' END)
                    ON CONFLICT(day) DO NOTHING
                `).run({ day: start });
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

    function append(type, { key, occurrenceId, day, instant }) {
        requireText(occurrenceId);
        validateDay(day);
        instant = normalizeInstant(instant);
        const request = { type, occurrenceId, day, instant };
        return execute(key, request, () => {
            const sequence = nextSequence(read(occurrenceId), type);
            const result = { occurrenceId, sequence };
            const revision = record(key, request, result);
            db.prepare(`
                INSERT INTO events(revision, occurrence_id, sequence, type, effective_day, instant_utc)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(revision, occurrenceId, sequence, type, day, instant);
            return result;
        });
    }

    return {
        createHabit,
        complete: input => append('complete', input),
        reopen: input => append('reopen', input),
        read,
        dayTotals,
        close: () => db.close()
    };
}
