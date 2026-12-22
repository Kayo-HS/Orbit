import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chooseSession, goalRule, normalizeAction, weekSlots } from '../../application/weekly.js';
import {
    planningRule,
    profile,
    planForDay,
    dayInterval,
    registration,
    describeOccurrence,
    nextSequence,
    normalizeInstant,
    requireText,
    validateDay,
    validEvents
} from '../../application/habits.js';

import { catalog, digest, effectiveRule, manage } from './catalog.js';

const busyTimeoutMs = 2000;
const applicationId = 0x4f524254; // ORBT, como na primeira migração.
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

function failure(code, message) {
    return Object.assign(new Error(message), { code });
}

function migrateVersionThree(db) {
    db.exec(`
        CREATE TABLE habit_profiles (
            habit_id TEXT PRIMARY KEY REFERENCES habits(id),
            settings TEXT NOT NULL CHECK(json_valid(settings)),
            pauses TEXT NOT NULL CHECK(json_valid(pauses))
        ) STRICT;
        INSERT INTO habit_profiles SELECT id, '{}', '[]' FROM habits;
        CREATE TABLE retired_ids (digest TEXT PRIMARY KEY) STRICT;
        PRAGMA user_version = 4;
    `);
}

function migrateVersionTwo(db) {
    db.exec(`
        CREATE TABLE lineage (
            singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
            generation TEXT NOT NULL CHECK (length(generation) > 0)
        ) STRICT;
        PRAGMA user_version = 3;
    `);
    db.prepare('INSERT INTO lineage VALUES (1, ?)').run(randomUUID());
}

function matchesRequest(saved, request) {
    if (saved === JSON.stringify(request)) return true;

    // O formato anterior só documentava a data de início.
    const { type, id, title, requestedStart, today, retroactive } = request;
    if (type !== 'create' || request.rule || request.settings || retroactive || requestedStart !== today) return false;
    return saved === JSON.stringify({ type, id, title, start: today });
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

    function transaction(work, mode = 'IMMEDIATE') {
        db.exec('BEGIN ' + mode);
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
            if ([3, 4].includes(version) && application === applicationId) {
                if (version === 3) migrateVersionThree(db);
                generation();
                return;
            }
            if (version === 1 && application === applicationId) {
                migrateVersionOne(db);
            } else if (!version && !application && !db.prepare('SELECT 1 FROM sqlite_schema LIMIT 1').get()) {
                db.exec(schema);
            } else if (version !== 2 || application !== applicationId) {
                throw new Error('Versão de esquema incompatível');
            }
            migrateVersionTwo(db);
            migrateVersionThree(db);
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

    function generation() {
        const row = db.prepare('SELECT generation FROM lineage WHERE singleton = 1').get();
        if (!row?.generation) throw new Error('Geração ausente');
        return row.generation;
    }

    function revision() {
        return db.prepare('SELECT coalesce(max(revision), 0) AS revision FROM operations').get().revision;
    }

    function item(id) {
        const { habitId, title, plannedDay, isCompleted, creditDay, kind = 'daily', events } = read(id);
        const validSequences = validEvents(events).filter(event => event.type === 'complete')
            .map(event => event.sequence);
        const earnedBonus = kind === 'extra' && events.some(event => validSequences.includes(event.sequence)
            && event.day === plannedDay);
        return { occurrenceId: id, habitId, title, isCompleted, creditDay, kind, validSequences, earnedBonus };
    }

    function history(id) {
        return db.prepare(`
            SELECT e.occurrence_id AS occurrenceId, e.sequence, e.effective_day AS day,
                   e.instant_utc AS instant, o.kind, o.position
            FROM events e JOIN occurrences o ON o.id = e.occurrence_id
            WHERE o.habit_id = ? AND e.type = 'complete' AND NOT EXISTS (
                SELECT 1 FROM events correction WHERE correction.occurrence_id = e.occurrence_id
                    AND correction.target_sequence = e.sequence
            ) ORDER BY e.revision DESC
        `).all(id).map(row => ({ ...row }));
    }

    function projection(day, habits, today, includeGoals = true) {
        const items = db.prepare('SELECT id FROM occurrences WHERE planned_day = ? ORDER BY rowid')
            .all(day).map(row => item(row.id)).filter(row => {
                const habit = habits.find(h => h.id === row.habitId);
                return effectiveRule(habit, day) || row.validSequences.length;
            });
        const goals = [];
        let covered = false;
        for (const habit of habits) {
            const { id, title } = habit;
            const rule = effectiveRule(habit, day);
            if (!rule) continue;
            covered = true;
            if (rule.type === 'goal') {
                if (!includeGoals) continue;
                const slots = weeklyState(id, day, habit).slots.map(slot => ({
                    ...slot, isCompleted: read(slot.id)?.isCompleted ?? false
                }));
                goals.push({ id, title, slots });
                continue;
            }
            if (!today || items.some(row => row.habitId === id)) continue;
            for (const occurrence of planForDay(rule, day).occurrences) {
                items.push({
                    occurrenceId: occurrence.id, habitId: id, title, kind: 'daily',
                    isCompleted: false, creditDay: null, validSequences: []
                });
            }
        }
        let totals = dayTotals(day);
        if (today && (covered || totals.coverage === 'known')) {
            const mandatory = items.filter(row => row.kind !== 'extra');
            totals = {
                coverage: 'known',
                planned: mandatory.length,
                completed: mandatory.filter(row => row.creditDay === day).length,
                bonus: items.filter(row => row.kind === 'extra' && row.earnedBonus).length,
                activity: totals.activity ?? 0
            };
        }
        return { day, totals, items, goals };
    }

    function snapshot(day, today) {
        validateDay(day);
        return transaction(() => {
            const plans = catalog(db);
            const habits = plans.map(({ versions, breaks, ...habit }) => ({
                ...habit, history: history(habit.id)
            }));
            return {
                generation: generation(), revision: revision(), habits,
                ...projection(day, plans, today)
            };
        }, 'DEFERRED');
    }

    function range(start, end, today) {
        validateDay(start);
        validateDay(end);
        return transaction(() => {
            const plans = catalog(db);
            const days = [];
            for (let day = start; day < end; day = dayInterval(day).end) {
                days.push({ day, totals: projection(day, plans, today, false).totals });
            }
            return { generation: generation(), revision: revision(), days };
        }, 'DEFERRED');
    }

    function execute(key, request, context, work) {
        requireText(key);
        return transaction(() => {
            if (context && context.generation !== generation()) {
                throw failure('generation_conflict', 'Geração divergente');
            }
            if (db.prepare('SELECT 1 FROM operations WHERE request_key = ?').get('retired:' + digest(key))) {
                throw failure('key_conflict', 'Intenção removida');
            }
            const storedKey = request.type === 'delete' ? 'deletion:' + digest(key) : key;
            const alternate = request.type === 'delete' ? key : 'deletion:' + digest(key);
            if (db.prepare('SELECT 1 FROM operations WHERE request_key = ?').get(alternate)) {
                throw failure('key_conflict', 'Conflito de chave de operação');
            }
            const saved = db.prepare('SELECT request, result FROM operations WHERE request_key = ?').get(storedKey);
            if (saved && !matchesRequest(saved.request, request)) {
                throw failure('key_conflict', 'Conflito de chave de operação');
            }
            const result = saved ? JSON.parse(saved.result) : work();
            if (!context) return result;
            // Escolher ou cancelar não grava operação. Só nesses casos usamos a revisão da leitura.
            const operation = db.prepare('SELECT revision FROM operations WHERE request_key = ?').get(storedKey);
            return { generation: context.generation, revision: operation?.revision ?? revision(), result };
        });
    }

    function record(key, request, result) {
        return db.prepare(`
            INSERT INTO operations(request_key, request, result) VALUES (?, ?, ?)
        `).run(request.type === 'delete' ? 'deletion:' + digest(key) : key,
            JSON.stringify(request), JSON.stringify(result)).lastInsertRowid;
    }

    function rebuildDailyPlans(start, today) {
        const habits = catalog(db);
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
            for (const habit of habits) {
                const rule = effectiveRule(habit, day);
                if (!rule || rule.type === 'goal') continue;
                if (rule.changes) throw new Error('Versão diária inválida');
                for (const occurrence of planForDay(rule, day).occurrences) {
                    insert.run(occurrence.id, rule.id, rule.version, day);
                }
            }
            if (day === today) break;
            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
    }

    function insertHabit(title, rule, settings = {}) {
        if (db.prepare('SELECT 1 FROM retired_ids WHERE digest = ?').get(digest(rule.id))) {
            throw failure('state_conflict', 'Identidade removida');
        }
        const { changes } = db.prepare(`
            INSERT INTO habits(id, title) VALUES (?, ?) ON CONFLICT(id) DO NOTHING
        `).run(rule.id, title);
        if (!changes) throw failure('state_conflict', 'Hábito já existente');
        db.prepare("INSERT INTO habit_profiles VALUES (?, ?, '[]')").run(rule.id, JSON.stringify(settings));
        db.prepare(`
            INSERT INTO versions(habit_id, version, starts_on, rule) VALUES (?, ?, ?, ?)
        `).run(rule.id, rule.version, rule.start, JSON.stringify(rule));
    }

    function createHabit(input, context) {
        const { key, id } = input;
        requireText(id);
        requireText(input.title);
        const title = input.title.trim();
        const dates = registration(input);
        const start = dates.effectiveStart;
        const rule = planningRule(input);
        const settings = profile(input);
        const request = { type: 'create', id, title, ...dates };
        if (input.rule) request.rule = rule;
        if (Object.keys(settings).some(field => Object.hasOwn(input, field))) request.settings = settings;
        return execute(key, request, context, () => {
            const { occurrences, slots } = planForDay(rule, start);
            const [occurrence] = occurrences;
            insertHabit(title, rule, settings);
            if (rule.type === 'goal') saveReservations(rule, slots);
            if (dates.retroactive) {
                rebuildDailyPlans(start, dates.today);
            } else {
                includeDay(start);
                if (occurrence) db.prepare(`
                    INSERT INTO occurrences(id, habit_id, version, planned_day) VALUES (?, ?, ?, ?)
                `).run(occurrence.id, id, rule.version, start);
            }

            // Dias posteriores ainda não incluem a nova rotina.
            db.prepare("UPDATE days SET coverage = 'unknown' WHERE day > ?")
                .run(dates.retroactive ? dates.today : start);
            const result = occurrence ? { occurrenceId: occurrence.id } : { id, slots };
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

    function saveReservations(rule, slots) {
        saveSlots(rule, slots);
        const reservedDates = new Set(slots.map(slot => slot.date));
        for (const { date } of rule.reservations ?? []) {
            if (reservedDates.has(date)) continue;
            const future = weekSlots(rule, date);
            saveSlots(rule, future);
            for (const slot of future) reservedDates.add(slot.date);
        }
    }

    function createGoal(input, context) {
        requireText(input.title);
        const title = input.title.trim();
        const rule = goalRule(input);
        const request = { type: 'goal', title, rule };
        return execute(input.key, request, context, () => {
            insertHabit(title, rule);
            const slots = weekSlots(rule, rule.start);
            includeDay(rule.start);
            saveReservations(rule, slots);
            const result = { slots };
            record(input.key, request, result);
            return result;
        });
    }

    function weeklyState(id, day, knownHabit) {
        requireText(id);
        validateDay(day);
        const habit = knownHabit ?? catalog(db).find(row => row.id === id);
        if (!habit) throw failure('not_found', 'Meta inexistente');
        const rule = effectiveRule(habit, day);
        if (!rule) throw failure('state_conflict', 'Fora da vigência');
        if (rule.type !== 'goal') throw new RangeError('Meta semanal obrigatória');
        const forecast = weekSlots(rule, day);
        if (!forecast.length) return { rule, slots: [] };
        const slots = db.prepare(`
            SELECT id, week_start AS week, position, planned_day AS date FROM occurrences
            WHERE habit_id = ? AND version = ? AND week_start = ? ORDER BY position
        `).all(id, rule.version, forecast[0].week).map(slot => ({ ...slot }));
        // As atribuições atuais prevalecem sobre as reservas originais após antecipação.
        if (!slots.length) return { rule, slots: forecast };
        for (const slot of slots) {
            if (!slot.date || effectiveRule(habit, slot.date)?.version === rule.version) continue;
            if (!read(slot.id)?.events.length) slot.date = null;
        }
        const reservations = slots.filter(slot => slot.date).map(({ date, position }) => ({ date, position }));
        return { rule: { ...rule, reservations }, slots };
    }

    function perform({ key, id, day, instant, action }, context) {
        const request = {
            type: 'perform', id, day, instant: normalizeInstant(instant), action: normalizeAction(action)
        };
        return execute(key, request, context, () => {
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
        if (type === 'complete' && !read(occurrenceId)) materialize(occurrenceId, day);
        const occurrence = read(occurrenceId);
        if (occurrence?.plannedDay === null) throw new RangeError('Escolha uma vaga antes de concluir');
        if (type === 'complete' && occurrence && !occurrence.events.length) {
            const habit = catalog(db).find(row => row.id === occurrence.habitId);
            if (effectiveRule(habit, occurrence.plannedDay)?.version !== occurrence.version) {
                throw failure('state_conflict', 'Reserva fora da vigência');
            }
        }
        if (occurrence?.kind === 'slot' && type === 'complete' && day < occurrence.plannedDay) {
            throw new RangeError('Antecipação exige escolha explícita');
        }
        let sequence;
        try {
            sequence = nextSequence(occurrence, type, targetSequence);
        } catch (error) {
            error.code = occurrence ? 'state_conflict' : 'not_found';
            throw error;
        }
        const result = { occurrenceId, sequence };
        const revision = record(key, request, result);
        db.prepare(`
            INSERT INTO events(revision, occurrence_id, sequence, type, effective_day, instant_utc, target_sequence)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(revision, occurrenceId, sequence, type, day, instant, targetSequence ?? null);
        return result;
    }

    function append(type, { key, occurrenceId, day, instant, targetSequence }, context) {
        requireText(occurrenceId);
        validateDay(day);
        instant = normalizeInstant(instant);
        const request = { type, occurrenceId, day, instant };
        if (type === 'correct') request.targetSequence = targetSequence;
        return execute(key, request, context, () => writeEvent(key, request, type, occurrenceId));
    }

    function change(type, input, context) {
        const { key, id, expectedRevision, ...fields } = input;
        const request = type === 'delete'
            ? { type, digest: digest(JSON.stringify(input)) }
            : { type, id, expectedRevision, ...fields };
        return execute(key, request, context, () => {
            if (expectedRevision !== revision()) throw failure('state_conflict', 'Revisão desatualizada');
            const rule = manage(db, type, input);
            if (rule?.type === 'goal') saveReservations(rule, weekSlots(rule, rule.start));
            const result = { changed: true };
            record(key, request, result);
            return result;
        });
    }

    // GET projeta sem escrever. A primeira conclusão materializa apenas a identidade
    // confirmada pela regra vigente, na mesma transação do evento.
    function materialize(occurrenceId, day) {
        for (const habit of catalog(db)) {
            const rule = effectiveRule(habit, day);
            if (!rule || rule.type === 'goal') continue;
            if (!planForDay(rule, day).occurrences.some(row => row.id === occurrenceId)) continue;
            includeDay(day);
            db.prepare('INSERT INTO occurrences(id, habit_id, version, planned_day) VALUES (?, ?, ?, ?)')
                .run(occurrenceId, habit.id, rule.version, day);
            return;
        }
    }

    const commands = {
        archive: (input, context) => change('archive', input, context),
        reactivate: (input, context) => change('reactivate', input, context),
        edit: (input, context) => change('edit', input, context),
        delete: (input, context) => change('delete', input, context),
        createHabit,
        createGoal,
        perform,
        correct: (input, context) => append('correct', input, context),
        complete: (input, context) => append('complete', input, context),
        reopen: (input, context) => append('reopen', input, context)
    };

    function mutate(method, input, generation) {
        if (!Object.hasOwn(commands, method)) throw new RangeError('Operação desconhecida');
        return commands[method](input, { generation });
    }

    return {
        ...commands,
        week: (id, day) => weeklyState(id, day).slots,
        range,
        snapshot,
        mutate,
        read,
        dayTotals,
        close: () => db.close()
    };
}
