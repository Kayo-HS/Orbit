import { normalizeInstant, profile, requireText, validateDay } from './application/habits.js';

const bodyLimit = 16 * 1024;
// A cota vira uma lista de vagas na memória, mesmo em um pedido de poucos bytes.
const slotLimit = 1000;

export class RequestError extends Error {
    constructor(status, code, field) {
        super(code);
        this.status = status;
        this.payload = { code, field };
    }
}

function invalid(field) {
    if (field === 'quota') throw new RequestError(422, 'invalid_quota', field);
    throw new RequestError(422, 'invalid_field', field);
}

function object(value, field) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(field);
}

function fields(value, allowed, field = 'body') {
    object(value, field);
    if (Object.keys(value).some(key => !allowed.includes(key))) invalid(field);
}

function validate(input, field, check) {
    try {
        check(input[field]);
    } catch {
        invalid(field);
    }
}

export function checkDay(day) {
    validate({ day }, 'day', validateDay);
}

function positive(value, field) {
    if (!Number.isSafeInteger(value) || value < 1) invalid(field);
}

const goalFields = ['quota', 'initialQuota', 'dailyLimit', 'firstWeek', 'weekStart', 'reservations'];
const profileFields = ['category', 'color', 'icon', 'time'];
const options = {
    once: [],
    daily: [],
    weekly: ['weekdays'],
    monthly: ['missing'],
    interval: ['step'],
    goal: goalFields
};

function validateGoal(input) {
    positive(input.quota, 'quota');
    if (input.quota > slotLimit) invalid('quota');
    for (const field of ['initialQuota', 'dailyLimit']) {
        if (input[field] !== undefined) positive(input[field], field);
    }
    if (input.initialQuota > input.quota) invalid('initialQuota');
    if (input.firstWeek !== undefined && !['next', 'immediate'].includes(input.firstWeek)) {
        invalid('firstWeek');
    }
    const { weekStart, reservations = [] } = input;
    if (weekStart !== undefined && (!Number.isInteger(weekStart) || weekStart < 0 || weekStart > 6)) {
        invalid('weekStart');
    }
    if (!Array.isArray(reservations)) invalid('reservations');
    for (const reservation of reservations) {
        fields(reservation, ['date', 'position'], 'reservations');
        validate(reservation, 'date', validateDay);
        positive(reservation.position, 'reservations');
    }
}

function validateProfile(input) {
    try {
        profile(input);
    } catch (error) {
        invalid(profileFields.includes(error.message) ? error.message : 'body');
    }
    if (input.start !== undefined) validate(input, 'start', validateDay);
    const { rule } = input;
    if (rule === undefined) return;
    object(rule, 'rule');
    if (typeof rule.type !== 'string' || !Object.hasOwn(options, rule.type)) invalid('rule');
    fields(rule, ['type', 'end', ...options[rule.type]], 'rule');
    if (rule.end !== undefined) validate(rule, 'end', validateDay);
    if (rule.type === 'goal') validateGoal(rule);
}

function validateChange(method, input) {
    const allowed = ['key', 'id', 'today', 'expectedRevision'];
    validate(input, 'id', requireText);
    validate(input, 'today', validateDay);
    if (!Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0) invalid('expectedRevision');
    if (method === 'delete') {
        allowed.push('confirmed');
        if (input.confirmed !== true) invalid('confirmed');
    }
    if (method === 'edit') {
        const editable = ['title', 'rule', ...profileFields];
        allowed.push('start', ...editable);
        if (!editable.some(field => Object.hasOwn(input, field))) invalid('body');
        if (input.start !== undefined && input.rule === undefined) invalid('start');
        if (input.title !== undefined) validate(input, 'title', requireText);
        if (input.rule !== undefined && (!input.start || input.start <= input.today)) invalid('start');
        validateProfile(input);
    }
    fields(input, allowed);
}

function validateInput(method, input) {
    object(input, 'body');
    validate(input, 'key', requireText);
    if (['archive', 'reactivate', 'delete', 'edit'].includes(method)) return validateChange(method, input);
    if (method === 'createHabit' || method === 'createGoal') {
        validate(input, 'id', requireText);
        validate(input, 'title', requireText);
        if (method === 'createGoal') {
            fields(input, ['key', 'id', 'title', 'start', ...goalFields]);
            validate(input, 'start', validateDay);
            return validateGoal(input);
        }
        fields(input, ['key', 'id', 'title', 'today', 'start', 'retroactive', 'confirmed', 'rule', ...profileFields]);
        validate(input, 'today', validateDay);
        validateProfile(input);
        for (const field of ['retroactive', 'confirmed']) {
            if (input[field] !== undefined && typeof input[field] !== 'boolean') invalid(field);
        }
        return;
    }

    checkDay(input.day);
    validate(input, 'instant', normalizeInstant);
    const common = ['key', 'day', 'instant'];
    if (method === 'perform') {
        fields(input, [...common, 'id', 'action']);
        validate(input, 'id', requireText);
        // Cancelar e aguardar são decisões locais, sem confirmação de escrita.
        const { action } = input;
        object(action, 'action');
        if (['reserved', 'advance'].includes(action.kind)) {
            fields(action, ['kind', 'id'], 'action');
            validate(action, 'id', requireText);
        } else {
            fields(action, ['kind'], 'action');
            if (!['select', 'extra'].includes(action.kind)) invalid('action');
        }
        return;
    }
    validate(input, 'occurrenceId', requireText);
    const allowed = [...common, 'occurrenceId'];
    if (method === 'correct') {
        allowed.push('targetSequence');
        positive(input.targetSequence, 'targetSequence');
    }
    fields(input, allowed);
}

export async function readInput(request, method) {
    const media = request.headers['content-type'] ?? '';
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(media)) {
        throw new RequestError(415, 'unsupported_media');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > bodyLimit) throw new RequestError(413, 'body_too_large');
        chunks.push(chunk);
    }
    let input;
    try {
        const decoder = new TextDecoder('utf-8', { fatal: true });
        input = JSON.parse(decoder.decode(Buffer.concat(chunks)));
    } catch {
        throw new RequestError(400, 'invalid_json');
    }
    validateInput(method, input);
    return input;
}
