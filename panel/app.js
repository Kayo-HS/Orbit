'use strict';

const byId = id => document.getElementById(id);
const day = byId('day');
const editor = byId('editor');
const choice = byId('choice');
const notice = byId('notice');
const retry = byId('retry');
const retired = new Set();
const states = {
    unknown: 'Sem dados suficientes',
    rest: 'Descanso',
    active_rest: 'Descanso ativo',
    future: 'Previsão',
    partial: 'Em andamento',
    empty: 'Tudo por começar',
    complete: 'Plano completo',
    golden: 'Golden Day'
};
const pages = {
    home: 'Meu painel',
    library: 'Meus hábitos',
    calendar: 'Calendário',
    statistics: 'Estatísticas',
    settings: 'Configurações'
};
let view = 'home';
let visual = {};
try {
    visual = JSON.parse(localStorage.getItem('orbit.visual')) ?? {};
} catch {
    // A navegação ainda funciona se o navegador bloquear armazenamento local.
}

function applyVisual() {
    if (window.OrbitPreferences) {
        visual = window.OrbitPreferences.normalize(visual);
        window.OrbitPreferences.apply(visual);
    }
    byId('order').value = visual.order ?? 'list';
    byId('theme').value = visual.theme ?? 'auto';
    byId('orbit').setAttribute('data-theme', byId('theme').value);
    byId('orbit').classList.toggle('compact', Boolean(visual.compact));
    byId('collapse').setAttribute('aria-expanded', String(!visual.compact));
    try {
        localStorage.setItem('orbit.visual', JSON.stringify(visual));
    } catch {
        notice.textContent = 'Preferências disponíveis somente nesta página.';
    }
}

function pruneOrder(habits) {
    if (!Array.isArray(visual.ids) || !Array.isArray(habits)) return;
    const existing = new Set(habits.map(habit => habit.id));
    const preserved = visual.ids.filter(id => existing.has(id));
    if (preserved.length === visual.ids.length) return;
    visual.ids = preserved;
    applyVisual();
}

function selectDay(date) {
    if (pending) return;
    day.value = date;
    navigate('home', false);
    load();
}

function navigate(page, refresh = true) {
    view = page;
    for (const id of Object.keys(pages)) {
        byId(id).hidden = page !== id;
        byId('nav-' + id).setAttribute('aria-current', page === id ? 'page' : 'false');
    }
    byId('pageTitle').textContent = pages[page];
    if (refresh && current) refreshCalendar(current);
}

function refreshCalendar(data) {
    window.orbitCalendar?.(data, view, selectDay, visual.map, mode => {
        visual.map = mode;
        applyVisual();
    });
}

let current;
let reading = 0;
let revision = 0;
let pending;
let writing = false;
let saved = false;
let review = false;

function today() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function format(date) {
    return date.split('-').reverse().join('/');
}

function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
}

function button(text, action) {
    const node = element('button', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
}

function eventData() {
    return { day: current.day, instant: new Date().toISOString() };
}

function itemRow(item, caption, future, simple) {
    const label = element('label');
    label.className = 'row';
    const check = element('input');
    check.type = 'checkbox';
    check.checked = item.isCompleted;
    check.value = item.occurrenceId;
    check.disabled = future;
    check.addEventListener('change', () => {
        check.checked = item.isCompleted;
        submit(item.isCompleted ? 'reopen' : 'complete', {
            ...eventData(), occurrenceId: item.occurrenceId
        });
    });
    if (!item.isCompleted && item.creditDay) caption += ' · Crédito mantido';
    check.setAttribute('aria-label', item.title + ' · ' + caption);
    const text = simple ? item.title : caption;
    label.append(check, element('span', text));
    return label;
}

function showHistory(habit) {
    byId('historyTitle').textContent = 'Histórico · ' + habit.title;
    const list = byId('completions');
    list.replaceChildren();
    for (const record of habit.history ?? []) {
        const row = element('article');
        const time = new Date(record.instant).toLocaleString('pt-BR');
        const description = record.position ? 'Vaga ' + record.position : 'Conclusão';
        row.append(element('strong', description + ' de ' + format(record.day)),
            element('small', 'Registrada em ' + time));
        row.append(button('Corrigir', () => {
            if (!confirm('Invalidar esta conclusão de ' + habit.title + ' registrada em ' + time + '?')) return;
            byId('history').close();
            submit('correct', {
                day: today(), instant: new Date().toISOString(),
                occurrenceId: record.occurrenceId, targetSequence: record.sequence
            });
        }));
        list.append(row);
    }
    if (!habit.history?.length) list.append(element('p', 'Nenhuma conclusão válida.'));
    byId('history').showModal();
}

function card(habit, items = [], goal, future = false) {
    const row = element('article');
    row.className = 'card';
    row.setAttribute('data-habit', habit.id);
    row.classList.toggle('task', true);
    const simple = !goal && items.length === 1 && items[0].kind === 'daily';
    const icon = button('', () => {
        const target = identity(habit);
        window.OrbitIcons.pick(habit.icon, value => submit('edit', { ...target, icon: value }));
    });
    icon.className = 'habit-icon';
    icon.setAttribute('aria-label', 'Trocar ícone de ' + habit.title);
    if (habit.color) icon.style.borderColor = habit.color;
    window.OrbitIcons?.paint(icon, habit.icon);
    const title = element('strong', habit.title);
    if (habit.color) title.style.borderColor = habit.color;
    const slots = goal?.slots ?? [];
    if (goal && slots.length) {
        const done = slots.filter(slot => slot.isCompleted).length;
        title.textContent += ' · ' + done + ' de ' + slots.length + ' sessões';
    }
    const content = element('div');
    content.className = simple ? 'task-content simple' : 'task-content';
    if (!simple) content.append(title);
    const tags = [habit.category, habit.time, habit.archived && 'Arquivado'];
    if (simple && !items[0].isCompleted && items[0].creditDay) tags.push('Crédito mantido');
    const caption = tags.filter(Boolean).join(' · ');
    row.append(content, icon);
    if (goal) {
        const details = element('details');
        details.append(element('summary', 'Vagas da semana'));
        for (const slot of slots) {
            const date = slot.date ? format(slot.date) : 'Livre';
            details.append(element('p', slot.position + ' · ' + date + (slot.isCompleted ? ' ✓' : '')));
        }
        content.append(details);
    }
    for (const item of items) {
        const slot = slots.find(candidate => candidate.id === item.occurrenceId);
        let caption = item.isCompleted ? 'Concluído' : 'Pendente';
        if (slot) caption = 'Vaga ' + slot.position;
        if (item.kind === 'extra') caption = 'Sessão extra';
        content.append(itemRow(item, caption, future, simple));
    }
    if (caption) content.append(element('small', caption));
    if (slots.length) {
        const trigger = button('Registrar sessão', () => perform(goal, { kind: 'select' }, trigger));
        trigger.disabled = future;
        content.append(trigger);
    }
    const menu = element('details');
    menu.className = 'actions';
    const summary = element('summary', '•••');
    summary.setAttribute('aria-label', 'Opções de ' + habit.title);
    menu.append(summary, button('Histórico', () => showHistory(habit)),
        button('Editar', () => openEditor(habit)));
    if (habit.archived) content.append(button('Reativar', () => submit('reactivate', identity(habit))));
    const remove = button('🗑', () => openRemoval(habit));
    remove.setAttribute('aria-label', 'Remover ' + habit.title);
    row.append(menu, remove);
    return row;
}

function place(order, source, destination) {
    const { ids, manual } = order;
    const next = [...ids];
    const from = ids.indexOf(source);
    const to = ids.indexOf(destination);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, source);
    // Só as posições do grupo arrastado mudam na ordem manual.
    const positions = new Set(ids);
    let cursor = 0;
    const updated = manual.map(id => positions.has(id) ? next[cursor++] : id);
    const remaining = (visual.ids ?? []).filter(id => !manual.includes(id));
    visual.ids = [...updated, ...remaining];
    applyVisual();
    renderCards(current);
    const moved = Array.from(byId('items').querySelectorAll?.('article') ?? [])
        .find(row => row.dataset.habit === source);
    moved?.focus();
}

function reorder(row, order, habit) {
    const index = order.ids.indexOf(habit.id);
    row.draggable = true;
    row.tabIndex = -1;
    row.addEventListener('dragstart', event => event.dataTransfer.setData('text/plain', habit.id));
    row.addEventListener('dragover', event => event.preventDefault());
    row.addEventListener('drop', event => {
        event.preventDefault();
        place(order, event.dataTransfer.getData('text/plain'), habit.id);
    });
    for (const delta of [-1, 1]) {
        const action = delta < 0 ? 'Subir' : 'Descer';
        const neighbor = order.ids[index + delta];
        const move = button(action, () => place(order, habit.id, neighbor));
        move.disabled = !neighbor;
        move.setAttribute('aria-label', action + ' ' + habit.title);
        row.children[0].append(move);
    }
}

function organize(entries, mode) {
    if (mode !== 'final' && mode !== 'grupo') return { list: entries, group: [] };
    const pending = [];
    const completed = [];
    for (const entry of entries) {
        const slots = entry.goal?.slots ?? [];
        const tasks = [...entry.items, ...slots];
        const done = tasks.length > 0 && tasks.every(task => task.isCompleted);
        if (done) completed.push(entry);
        else pending.push(entry);
    }
    if (mode === 'final') return { list: pending.concat(completed), group: [] };
    return { list: pending, group: completed };
}

function appendEntries(container, entries, manual, group, future) {
    const order = { manual, ids: entries.map(entry => entry.habit.id) };
    let previous;
    for (const { habit, items, goal } of entries) {
        if (group && group(habit) !== previous) {
            previous = group(habit);
            container.append(element('h3', previous));
        }
        const row = card(habit, items, goal, future);
        if (visual.order === 'manual') reorder(row, order, habit);
        container.append(row);
    }
}

function renderCards(data) {
    const list = byId('items');
    list.replaceChildren();
    const active = new Map();
    function include(id, fallback) {
        if (!active.has(id)) {
            const habit = data.habits?.find(candidate => candidate.id === id) ?? fallback;
            active.set(id, { habit, items: [] });
        }
        return active.get(id);
    }
    for (const item of data.items) include(item.habitId, item).items.push(item);
    for (const goal of data.goals) {
        if (goal.slots.length) include(goal.id, goal).goal = goal;
    }
    const order = visual.order;
    const entries = [...active.values()];
    if (order === 'manual') {
        const ranks = new Map(visual.ids?.map((id, index) => [id, index]));
        const rank = entry => ranks.get(entry.habit.id) ?? entries.length + ranks.size;
        entries.sort((a, b) => rank(a) - rank(b));
    }
    const grouped = ['category', 'time'].includes(order);
    const group = habit => habit[order] || (order === 'category' ? 'Sem categoria' : 'Sem horário');
    if (grouped) entries.sort((a, b) => group(a.habit).localeCompare(group(b.habit), 'pt-BR'));
    const ids = entries.map(entry => entry.habit.id);
    const separate = order === 'manual' && visual.completed === 'final';
    const organized = organize(entries, separate ? 'grupo' : visual.completed);
    const heading = grouped ? group : null;
    const future = data.status === 'future';
    appendEntries(list, organized.list, ids, heading, future);
    if (separate) {
        appendEntries(list, organized.group, ids, heading, future);
    } else if (organized.group.length) {
        const completed = element('details');
        completed.className = 'completed';
        completed.open = visual.groupOpen !== false;
        completed.addEventListener('toggle', () => {
            if (!completed.isConnected) return;
            visual.groupOpen = completed.open;
            applyVisual();
        });
        completed.append(element('summary', 'Concluídos (' + organized.group.length + ')'));
        appendEntries(completed, organized.group, ids, heading, future);
        list.append(completed);
    }
    if (!entries.length) list.append(element('p', 'Nenhum hábito registrado neste dia.'));
}

function renderLibrary(habits = []) {
    const library = byId('library');
    library.replaceChildren();
    for (const archived of [false, true]) {
        library.append(element('h2', archived ? 'Arquivados' : 'Ativos'));
        const group = habits.filter(habit => Boolean(habit.archived) === archived);
        for (const habit of group) library.append(card(habit));
        if (!group.length) library.append(element('p', 'Nenhum hábito nesta lista.'));
    }
}

function perform(goal, action, trigger) {
    choice.close();
    submit('perform', { ...eventData(), id: goal.id, action }, trigger);
}

function offerChoice(goal, options) {
    const list = byId('options');
    list.replaceChildren();
    for (const slot of goal.slots) {
        if (options.advance?.includes(slot.id)) {
            list.append(button('Antecipar vaga ' + slot.position + ' de ' + format(slot.date),
                () => perform(goal, { kind: 'advance', id: slot.id })));
        }
        if (options.reserved?.includes(slot.id)) {
            list.append(button('Usar reserva ' + slot.position,
                () => perform(goal, { kind: 'reserved', id: slot.id })));
        }
    }
    if (options.extra) {
        list.append(button('Registrar extra e manter reservas', () => perform(goal, { kind: 'extra' })));
    }
    choice.showModal();
}

function render(data) {
    const { day, progress, status, totals, items, goals } = data;
    byId('dateLabel').textContent = new Date(day + 'T12:00').toLocaleDateString('pt-BR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const percent = progress === null ? '' : ' · ' + Math.round(progress * 100) + '%';
    const title = byId('status');
    title.textContent = states[status] + percent;
    title.classList.toggle('golden', status === 'golden');
    byId('bar').hidden = progress === null;
    byId('bar').value = progress ?? 0;
    const summary = [];
    if (totals.coverage === 'known') summary.push(totals.completed + '/' + totals.planned + ' créditos');
    if (totals.activity !== undefined) summary.push(totals.activity + ' atividades');
    if (totals.bonus !== undefined) summary.push(totals.bonus + ' bônus');
    byId('summary').textContent = summary.join('   ·   ');
    renderCards(data);
    renderLibrary(data.habits);
    byId('dashboard').hidden = false;
    refreshCalendar(data);
}

function lock(busy, blocked = busy) {
    byId('dashboard').setAttribute('aria-busy', String(busy));
    day.disabled = byId('today').disabled = Boolean(pending);
    byId('newHabit').disabled = blocked;
    byId('order').disabled = blocked;
    byId('items').inert = blocked;
    byId('library').inert = blocked;
    retry.hidden = busy || !blocked;
}

function hasText(value) {
    return typeof value === 'string' && value.trim().length > 0;
}

function validItem(item) {
    return hasText(item.occurrenceId) && hasText(item.title)
        && ['daily', 'slot', 'extra'].includes(item.kind) && typeof item.isCompleted === 'boolean'
        && (item.creditDay === null || hasText(item.creditDay))
        && Array.isArray(item.validSequences)
        && item.validSequences.every(sequence => Number.isSafeInteger(sequence) && sequence > 0);
}

function validGoal(goal) {
    return hasText(goal.id) && hasText(goal.title) && Array.isArray(goal.slots)
        && goal.slots.every(slot => hasText(slot.id) && Number.isSafeInteger(slot.position)
            && (slot.date === null || hasText(slot.date)));
}

function validate(data, date) {
    if (data.day !== date || typeof data.generation !== 'string' || !data.generation
        || !Number.isSafeInteger(data.revision) || !Object.hasOwn(states, data.status)
        || !['known', 'unknown'].includes(data.totals.coverage)
        || !(data.progress === null || Number.isFinite(data.progress))
        || !Array.isArray(data.items) || !data.items.every(validItem)
        || !Array.isArray(data.goals) || !data.goals.every(validGoal)) throw new Error();
}

async function load(message = '') {
    if (pending || !day.value) return;
    const date = day.value;
    const ticket = ++reading;
    if (date !== current?.day) byId('dashboard').hidden = true;
    lock(true);
    notice.textContent = 'Carregando…';
    try {
        const response = await fetch('/api/days/' + date, { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (ticket !== reading || day.value !== date) return;
        validate(data, date);
        if (retired.has(data.generation)) throw new Error();
        if (current && current.generation !== data.generation) {
            retired.add(current.generation);
            revision = 0;
            review = true;
        }
        if (data.revision < revision) throw new Error();
        pruneOrder(data.habits);
        render(data);
        current = data;
        revision = data.revision;
        saved = false;
        lock(false, review);
        notice.textContent = review ? 'Base alterada. Confira os dados antes de continuar.' : message;
        retry.textContent = 'Revisei os dados';
    } catch {
        if (ticket !== reading) return;
        lock(false, true);
        notice.textContent = saved ? 'Salvo. Atualização pendente' : 'Leitura indisponível. Dados desatualizados.';
        retry.textContent = 'Tentar novamente';
    }
}

function submit(route, data, trigger) {
    if (pending || review || current.day !== day.value) return;
    pending = { route, trigger, generation: current.generation, body: { ...data, key: crypto.randomUUID() } };
    send();
}

async function send() {
    if (writing) return;
    const { route, trigger, generation, body } = pending;
    writing = true;
    reading++;
    lock(true);
    notice.textContent = 'Salvando…';
    let response;
    let data;
    try {
        response = await fetch('/api/' + route, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Orbit-Generation': generation },
            body: JSON.stringify(body)
        });
        data = await response.json();
        if (response.status >= 500 || (response.ok && !Number.isSafeInteger(data.revision))) throw new Error();
    } catch {
        lock(false, true);
        retry.textContent = 'Tentar novamente';
        notice.textContent = 'Sem confirmação. Repita o mesmo pedido.';
        return;
    } finally {
        writing = false;
    }
    pending = null;
    lock(false);
    if (response.ok && data.generation === generation) {
        revision = Math.max(revision, data.revision);
        saved = true;
        await load('Salvo.');
        if (route === 'complete' || route === 'reopen') {
            const checks = byId('items').querySelectorAll?.('input[type=checkbox]') ?? [];
            const moved = Array.from(checks).find(check => check.value === body.occurrenceId);
            const group = moved?.closest('details.completed');
            if (group && !group.open) group.querySelector('summary').focus();
            else moved?.focus();
        }
    } else if (data.code === 'choice') {
        notice.textContent = '';
        // O bloqueio durante o POST removeu o foco. O diálogo nativo o devolverá aqui.
        trigger?.focus();
        offerChoice(current.goals.find(goal => goal.id === body.id), data);
    } else if (response.status === 422 && route === 'edit' && !body.title) {
        await load('Ícone recusado. Confira a escolha e tente novamente.');
    } else if (response.status === 422 && ['habits', 'edit'].includes(route)) {
        notice.textContent = '';
        byId('error').textContent = 'Confira o campo indicado, as datas e as opções de frequência.';
        editor.showModal();
        const editable = ['title', 'start', 'quota', 'end', 'step', 'dailyLimit', 'initialQuota', 'time'];
        const field = editable.includes(data.field) ? data.field : 'title';
        if (field === 'time') byId('personal').open = true;
        byId(field).focus();
    } else {
        review = data.code === 'generation_conflict' || response.status === 428 || response.ok;
        await load('Pedido recusado. Confira os dados antes de tentar outra ação.');
    }
}

let editing;
let removing;
let reservations = [];
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(name => {
    const label = element('label', name);
    const input = element('input');
    input.type = 'checkbox';
    label.append(input);
    byId('weekly').append(label);
    return input;
});

function reserve(slot = {}) {
    const row = element('div');
    row.className = 'row';
    const date = element('input');
    date.type = 'date';
    date.required = true;
    date.value = slot.date ?? '';
    date.setAttribute('aria-label', 'Data da reserva');
    const position = element('input');
    position.type = 'number';
    position.min = 1;
    position.required = true;
    position.value = slot.position ?? reservations.length + 1;
    position.setAttribute('aria-label', 'Posição da vaga');
    reservations.push({ date, position });
    row.append(date, position, button('Retirar', () => {
        reservations = reservations.filter(item => item.date !== date);
        row.remove();
    }));
    byId('reservations').append(row);
}

function updateStart() {
    const start = byId('start').value;
    byId('retro').checked = false;
    byId('past').hidden = Boolean(editing) || !start || start >= today();
    byId('warning').textContent = 'Recalcular de ' + format(start) + ' até hoje, alterando o progresso anterior.';
}

function updateRule() {
    const type = byId('frequency').value;
    for (const mode of ['goal', 'weekly', 'interval', 'monthly']) {
        byId(mode).hidden = type !== mode;
        byId(mode).disabled = type !== mode;
    }
    byId('planning').hidden = Boolean(editing && !byId('changePlan').checked);
    byId('planning').disabled = byId('planning').hidden;
    byId('until').hidden = type === 'once';
    byId('end').disabled = type === 'once';
    byId('initialQuota').disabled = byId('firstWeek').value === 'next';
    updateStart();
}

function openEditor(habit) {
    editing = habit;
    byId('create').reset();
    byId('heading').textContent = habit ? 'Editar hábito' : 'Novo hábito';
    byId('editPlan').hidden = !habit;
    byId('title').value = habit?.title ?? '';
    byId('personal').open = Boolean(habit);
    const defaults = { category: '', time: '', icon: '●', color: '#7650ce' };
    for (const [key, fallback] of Object.entries(defaults)) byId(key).value = habit?.[key] || fallback;
    window.OrbitIcons?.refresh();

    const rule = habit?.rule ?? {};
    byId('frequency').value = rule.type ?? 'daily';
    byId('firstWeek').value = rule.firstWeek ?? 'immediate';
    byId('missing').value = rule.missing ?? 'skip';
    byId('end').value = rule.end ?? '';
    byId('step').value = rule.step ?? 2;
    byId('quota').value = rule.quota ?? 3;
    byId('initialQuota').value = rule.initialQuota ?? '';
    byId('dailyLimit').value = rule.dailyLimit ?? '';
    weekdays.forEach((input, index) => {
        input.checked = rule.weekdays?.includes(index) ?? false;
    });
    // Uma nova versão precisa começar depois da última vigência já registrada.
    const lastDay = rule.start > today() ? rule.start : today();
    const firstAllowed = new Date(lastDay + 'T00:00Z');
    firstAllowed.setUTCDate(firstAllowed.getUTCDate() + 1);
    const effectiveDate = firstAllowed.toISOString().slice(0, 10);
    byId('start').min = habit ? effectiveDate : '';
    byId('start').value = habit ? effectiveDate : today();
    reservations = [];
    byId('reservations').replaceChildren();
    for (const slot of rule.reservations ?? []) {
        if (slot.date >= byId('start').value) reserve(slot);
    }
    byId('error').textContent = '';
    updateRule();
    editor.showModal();
}

function readRule() {
    const type = byId('frequency').value;
    const rule = { type };
    if (type !== 'once' && byId('end').value) rule.end = byId('end').value;
    if (type === 'monthly') rule.missing = byId('missing').value;
    if (type === 'interval') rule.step = Number(byId('step').value);
    if (type === 'weekly') rule.weekdays = weekdays.flatMap((input, index) => input.checked ? [index] : []);
    if (type === 'goal') {
        rule.quota = Number(byId('quota').value);
        rule.firstWeek = byId('firstWeek').value;
        for (const key of ['dailyLimit', 'initialQuota']) {
            if (!byId(key).disabled && byId(key).value) rule[key] = Number(byId(key).value);
        }
        rule.reservations = reservations.map(({ date, position }) => ({
            date: date.value,
            position: Number(position.value)
        }));
    }
    return rule;
}

function identity(habit) {
    return { id: habit.id, expectedRevision: current.revision, today: today() };
}

byId('create').addEventListener('submit', event => {
    event.preventDefault();
    const title = byId('title').value.trim();
    if (!title) {
        byId('error').textContent = 'Informe um nome.';
        byId('title').focus();
        return;
    }
    const data = editing ? identity(editing) : { id: crypto.randomUUID(), today: today() };
    data.title = title;
    for (const field of ['category', 'color', 'time', 'icon']) data[field] = byId(field).value.trim();
    if (!data.icon) data.icon = '●';
    if (!byId('planning').disabled) {
        data.start = byId('start').value;
        data.rule = readRule();
        if (data.rule.weekdays?.length === 0) {
            byId('error').textContent = 'Selecione pelo menos um dia da semana.';
            weekdays[0].focus();
            return;
        }
        if (data.start < today() && byId('retro').checked) {
            data.retroactive = true;
            data.confirmed = true;
        }
    }
    editor.close();
    submit(editing ? 'edit' : 'habits', data);
});

function openRemoval(habit) {
    removing = identity(habit);
    byId('removeTitle').textContent = 'Remover “' + habit.title + '”?';
    byId('scope').textContent = habit.archived
        ? 'Este hábito está arquivado.'
        : 'O plano de hoje permanece. A partir de amanhã, não haverá cobranças. O histórico e os créditos ficam guardados. Reative em Meus hábitos.';
    byId('archive').hidden = habit.archived;
    byId('danger').open = false;
    byId('confirmDelete').checked = false;
    byId('deleteHabit').disabled = true;
    byId('removal').showModal();
}

byId('confirmDelete').addEventListener('change', () => {
    byId('deleteHabit').disabled = !byId('confirmDelete').checked;
});
byId('deleteHabit').addEventListener('keydown', event => {
    if (event.key === 'Enter') event.preventDefault();
});
byId('deleteHabit').addEventListener('click', () => {
    if (!byId('confirmDelete').checked) return;
    byId('removal').close();
    submit('delete', { ...removing, confirmed: true });
});
byId('archive').addEventListener('click', () => {
    byId('removal').close();
    submit('archive', removing);
});
byId('cancelRemoval').addEventListener('click', () => byId('removal').close());
byId('newHabit').addEventListener('click', () => openEditor());
byId('reserve').addEventListener('click', () => reserve());
for (const field of ['changePlan', 'frequency', 'firstWeek']) byId(field).addEventListener('change', updateRule);
byId('start').addEventListener('input', updateStart);
byId('cancel').addEventListener('click', () => editor.close());
byId('today').addEventListener('click', () => {
    day.value = today();
    load();
});
day.addEventListener('change', () => {
    if (day.value && day.validity && !day.reportValidity()) return;
    if (!day.value) day.value = today();
    load();
});
retry.addEventListener('click', () => {
    review = false;
    if (pending) send();
    else load();
});
window.addEventListener('focus', () => {
    if (!document.querySelector?.('dialog[open]') && !review) load();
});
for (const id of Object.keys(pages)) {
    byId('nav-' + id).addEventListener('click', () => navigate(id));
}
byId('theme').addEventListener('change', () => {
    visual.theme = byId('theme').value;
    applyVisual();
});
byId('collapse').addEventListener('click', () => {
    visual.compact = !visual.compact;
    applyVisual();
});
byId('defaults').addEventListener('click', () => {
    visual = {};
    applyVisual();
    if (current) renderCards(current);
});
byId('order').addEventListener('change', () => {
    visual.order = byId('order').value;
    applyVisual();
    if (current) renderCards(current);
});
window.OrbitPreferences?.mount(() => visual, () => {
    applyVisual();
    if (current) renderCards(current);
});
applyVisual();
navigate(view);
day.value = today();
load();
