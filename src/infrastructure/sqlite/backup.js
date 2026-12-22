import { DatabaseSync, backup } from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { chmodSync, linkSync, mkdtempDisposableSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { openStore } from './repository.js';
import { describeOccurrence, nextSequence, normalizeInstant, validateDay } from '../../application/habits.js';

const columns = {
    habits: 'id,title',
    versions: 'habit_id,version,starts_on,rule',
    days: 'day,coverage',
    occurrences: 'id,habit_id,version,planned_day',
    operations: 'revision,request_key,request,result',
    events: 'id,revision,occurrence_id,sequence,type,effective_day,instant_utc'
};

const primaryKeys = {
    habits: 'id',
    versions: 'habit_id,version',
    days: 'day',
    occurrences: 'id',
    operations: 'revision',
    events: 'id',
    lineage: 'singleton',
    habit_profiles: 'habit_id',
    retired_ids: 'digest'
};

function fieldsFor(version) {
    const fields = { ...columns };
    if (version >= 2) {
        fields.occurrences += ',kind,week_start,position';
        fields.events += ',target_sequence';
    }
    if (version >= 3) fields.lineage = 'singleton,generation';
    if (version >= 4) {
        fields.habit_profiles = 'habit_id,settings,pauses';
        fields.retired_ids = 'digest';
    }
    return fields;
}

function businessFields(version) {
    const fields = fieldsFor(version);
    delete fields.lineage;
    return fields;
}

function validateHistory(db, version) {
    const target = version === 1 ? 'NULL' : 'target_sequence';
    const rows = db.prepare(`
        SELECT occurrence_id, sequence, type, effective_day AS day, instant_utc AS instant,
               ${target} AS targetSequence
        FROM events ORDER BY occurrence_id, sequence
    `);
    let current;
    let events = [];
    for (const event of rows.iterate()) {
        if (current !== event.occurrence_id) {
            current = event.occurrence_id;
            events = [];
        }
        validateDay(event.day);
        normalizeInstant(event.instant);
        const previous = describeOccurrence({}, events);
        if (nextSequence(previous, event.type, event.targetSequence) !== event.sequence) {
            throw new Error('Sequência de eventos inconsistente');
        }
        events.push(event);
    }
}

function validate(db) {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    const application = db.prepare('PRAGMA application_id').get().application_id;
    if (application !== 0x4f524254 || ![1, 2, 3, 4].includes(version)) {
        throw new Error('Formato Orbit incompatível');
    }
    const fields = fieldsFor(version);
    const objects = db.prepare(`
        SELECT type, name FROM sqlite_schema WHERE type <> 'index' AND name NOT LIKE 'sqlite_%'
    `).all();
    if (objects.length !== Object.keys(fields).length) throw new Error('Esquema inesperado');
    for (const { type, name } of objects) {
        if (type !== 'table' || !Object.hasOwn(fields, name)) throw new Error('Objeto inesperado');
        const info = db.prepare('SELECT name, pk FROM pragma_table_xinfo(?)').all(name);
        const actual = info.map(row => row.name);
        const primaryKey = info.filter(row => row.pk).sort((a, b) => a.pk - b.pk).map(row => row.name);
        if (primaryKey.join() !== primaryKeys[name]) throw new Error('Chave primária inesperada');
        if (actual.sort().join() !== fields[name].split(',').sort().join()) {
            throw new Error('Colunas inesperadas');
        }
    }
    const indexes = db.prepare(`
        SELECT name FROM sqlite_schema WHERE type = 'index' AND sql IS NOT NULL ORDER BY name
    `).all();
    if (indexes.map(row => row.name).join() !== 'activity_by_day,plan_by_day') {
        throw new Error('Índices inesperados');
    }
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok'
        || db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Cópia inconsistente');
    if (version >= 3 && !db.prepare('SELECT generation FROM lineage WHERE singleton = 1').get()?.generation) {
        throw new Error('Geração ausente');
    }
    validateHistory(db, version);
    return version;
}

// A sequência completa de dados que determina créditos e totais é comparada antes de publicar.
function fingerprint(db, fields) {
    const hash = createHash('sha256');
    for (const [table, names] of Object.entries(fields)) {
        hash.update(table);
        const ordered = db.prepare(`SELECT ${names} FROM ${table} ORDER BY ${names}`);
        for (const row of ordered.iterate()) hash.update(JSON.stringify(row) + '\n');
    }
    return hash.digest('hex');
}

function verifyCopy(path, version, reference, restore) {
    const copy = new DatabaseSync(path, { readOnly: true });
    try {
        if (validate(copy) !== version || fingerprint(copy, fieldsFor(version)) !== reference) {
            throw new Error('Cópia divergente');
        }
        // A ativação altera somente a geração, acrescentada na versão 3.
        if (restore && version >= 3) return fingerprint(copy, businessFields(version));
        return reference;
    } finally {
        copy.close();
    }
}

function activate(path, originalFields, reference) {
    // A migração só pode ocorrer no destino isolado, após conferir a cópia em leitura.
    openStore(path).close();
    const db = new DatabaseSync(path);
    try {
        db.prepare('UPDATE lineage SET generation = ? WHERE singleton = 1').run(randomUUID());
        validate(db);
        if (fingerprint(db, originalFields) !== reference) throw new Error('Migração divergente');
    } finally {
        db.close();
    }
}

async function copyDatabase(sourcePath, destinationPath, restore, options = {}) {
    using staging = mkdtempDisposableSync(join(dirname(destinationPath), '.orbit-'));
    const path = join(staging.path, 'copy.sqlite');
    const source = new DatabaseSync(sourcePath, { readOnly: true });
    try {
        // Fixar a mesma revisão para a validação, a cópia nativa e a comparação.
        source.exec('BEGIN');
        const version = validate(source);
        const reference = fingerprint(source, fieldsFor(version));
        await backup(source, path, options);
        source.exec('COMMIT');
        chmodSync(path, 0o600);
        const beforeMigration = verifyCopy(path, version, reference, restore);
        if (restore) activate(path, businessFields(version), beforeMigration);
        // O vínculo atômico no mesmo sistema de arquivos nunca substitui um destino existente.
        linkSync(path, destinationPath);
    } finally {
        source.close();
    }
}

export function backupDatabase(sourcePath, destinationPath, options) {
    return copyDatabase(sourcePath, destinationPath, false, options);
}

export function restoreDatabase(sourcePath, destinationPath, options) {
    return copyDatabase(sourcePath, destinationPath, true, options);
}

if (import.meta.main) {
    const [operation, source, destination] = process.argv.slice(2);
    if (!['backup', 'restore'].includes(operation) || process.argv.length !== 5) {
        console.error('Uso: node src/infrastructure/sqlite/backup.js backup|restore origem destino');
        process.exitCode = 1;
    } else {
        try {
            const copy = operation === 'backup' ? backupDatabase : restoreDatabase;
            await copy(source, destination);
            console.log('Cópia verificada.');
        } catch {
            console.error('Falha na cópia. Verifique a origem e escolha um destino inédito.');
            process.exitCode = 1;
        }
    }
}
