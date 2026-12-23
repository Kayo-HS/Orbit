import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../panel/app.js', import.meta.url), 'utf8');

function panel(preferences = {}) {
    const elements = new Map();
    const requests = [];
    function element() {
        return {
            classList: { toggle() {} },
            setAttribute() {},
            addEventListener(type, listener) {
                this[type] = listener;
            },
            replaceChildren(...children) {
                this.children = children;
            },
            append(...children) {
                this.children = (this.children ?? []).concat(children);
            },
            focus() {
                this.focused = true;
            },
            showModal() {},
            reset() {},
            close() {}
        };
    }
    function getElementById(id) {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
    }
    const storage = new Map([['orbit.visual', JSON.stringify(preferences)]]);
    const context = {
        localStorage: {
            getItem: key => storage.get(key),
            setItem: (key, value) => storage.set(key, value)
        },
        document: { getElementById, createElement: element },
        window: element(),
        crypto,
        fetch(url, options) {
            const { promise, resolve, reject } = Promise.withResolvers();
            requests.push({ url, options, resolve, reject });
            return promise;
        }
    };
    runInNewContext(source, context);
    const snapshot = {
        day: getElementById('day').value,
        generation: 'a',
        revision: 12,
        progress: 1,
        status: 'complete',
        totals: { coverage: 'known', planned: 4, completed: 4, activity: 5, bonus: 0 },
        items: [],
        goals: []
    };
    async function respond(index, data, status = 200) {
        requests[index].resolve({ ok: status === 200, status, json: async () => data });
        await new Promise(resolve => setImmediate(resolve));
    }
    return { ...context, get: getElementById, requests, snapshot, respond };
}

test('concluídos respeitam a ordem e a reabertura com crédito fica pendente', () => {
    const { organize } = panel();
    const done = { items: [{ isCompleted: true }] };
    const reopened = { items: [{ isCompleted: false, creditDay: '2026-12-22' }] };
    const goal = { items: [], goal: { slots: [{ isCompleted: false }] } };
    const entries = Object.freeze([done, reopened, goal]);

    assert.deepEqual([...organize(entries, 'original').list], entries);
    assert.deepEqual([...organize(entries, 'final').list], [reopened, goal, done]);
    assert.deepEqual([...organize(entries, 'grupo').group], [done]);
    assert.deepEqual([...organize(entries, 'grupo').list], [reopened, goal]);
});

test('Configurações persistem tema sem alterar o plano e permitem restaurar padrões', () => {
    const { get, localStorage, requests } = panel();
    get('nav-settings').click();
    get('theme').value = 'dark';
    get('theme').change();
    assert.equal(JSON.parse(localStorage.getItem('orbit.visual')).theme, 'dark');
    get('defaults').click();
    assert.equal(get('theme').value, 'auto');
    assert.equal(requests.length, 1);
});

test('Uma leitura antiga dourada não substitui a revisão 12', async () => {
    const { window, get, respond, snapshot } = panel();
    window.focus();
    await respond(1, snapshot);
    await respond(0, { ...snapshot, revision: 11, status: 'golden' });

    assert.equal(get('status').textContent, 'Plano completo · 100%');
    assert.match(get('summary').textContent, /5 atividades.*0 bônus/);
});

test('Um item sem identidade bloqueia a escrita antes da renderização', async () => {
    const { get, respond, snapshot } = panel();
    const invalid = { title: 'Ler', isCompleted: false, creditDay: null, kind: 'daily', validSequences: [] };
    await respond(0, { ...snapshot, items: [invalid] });

    assert.equal(get('newHabit').disabled, true);
    assert.equal(get('items').inert, true);
});

test('Cancelar a escolha restaura o foco no botão da meta', async () => {
    const { get, respond, snapshot, requests } = panel();
    const goal = { id: 'g', title: 'Ler', slots: [{ id: 'v', position: 1, date: null }] };
    await respond(0, { ...snapshot, goals: [goal] });
    const trigger = get('items').children[0].children[0].children.at(-1);
    trigger.click();
    await respond(1, { code: 'choice', extra: true }, 409);
    get('choice').close();

    assert.equal(requests.length, 2);
    assert.equal(trigger.focused, true);
});

test('503 repete a intenção e falha de leitura após sucesso repete somente GET', async () => {
    const { get, respond, snapshot, requests } = panel();
    await respond(0, snapshot);
    get('newHabit').click();
    get('title').value = 'Ler';
    get('create').submit({ preventDefault() {} });
    await respond(1, {}, 503);
    get('retry').click();
    assert.deepEqual(requests[1].options, requests[2].options);

    await respond(2, { generation: 'a', revision: 13 });
    await respond(3, {}, 503);
    assert.equal(get('notice').textContent, 'Salvo. Atualização pendente');
    get('retry').click();
    assert.equal(requests[4].url, '/api/days/' + snapshot.day);
    assert.equal(requests[4].options.method, undefined);
});

test('Resposta perdida preserva o corpo e o conflito de geração exige revisão', async () => {
    const { get, requests, respond, snapshot } = panel();
    await respond(0, snapshot);
    get('newHabit').click();
    get('title').value = 'Ler';
    get('create').submit({ preventDefault() {} });
    requests[1].reject(new Error('Conexão interrompida'));
    await new Promise(resolve => setImmediate(resolve));

    get('retry').click();
    assert.deepEqual(requests[2].options, requests[1].options);
    await respond(2, { code: 'generation_conflict' }, 409);
    const restored = { ...snapshot, generation: 'b', revision: 1 };
    await respond(3, restored);
    assert.equal(get('newHabit').disabled, true);
    assert.equal(get('retry').textContent, 'Revisei os dados');

    get('retry').click();
    await respond(4, restored);
    assert.equal(get('newHabit').disabled, false);
    assert.equal(requests.filter(request => request.options.method === 'POST').length, 2);
});

test('Cadastro único preserva as três sessões livres como meta semanal', async () => {
    const { get, requests, respond, snapshot } = panel();
    await respond(0, snapshot);
    get('newHabit').click();
    get('title').value = 'Academia';
    get('frequency').value = 'goal';
    get('frequency').change();
    get('quota').value = '3';
    get('create').submit({ preventDefault() {} });

    const body = JSON.parse(requests[1].options.body);
    assert.equal(body.rule.type, 'goal');
    assert.equal(body.rule.quota, 3);
    assert.equal(requests[1].url, '/api/habits');
});

test('Abrir e cancelar a remoção preserva as duas identidades homônimas', async () => {
    const { get, requests, respond, snapshot } = panel();
    const habits = ['1', '2'].map(id => ({ id, title: 'Ahhh', rule: { type: 'daily' } }));
    await respond(0, { ...snapshot, habits });

    const cards = get('library').children.filter(child => child.className === 'card');
    assert.equal(cards.length, 2);
    cards[0].children.at(-1).click();
    get('cancelRemoval').click();
    assert.equal(requests.length, 1);
});

test('A exclusão exige confirmação e usa a revisão vista na abertura do diálogo', async () => {
    const { get, requests, respond, snapshot } = panel();
    const habits = [{ id: 'ah', title: 'Ahhh', archived: false }];
    await respond(0, { ...snapshot, habits });
    const card = get('library').children.find(child => child.className === 'card');

    card.children.at(-1).click();
    get('deleteHabit').click();
    assert.equal(requests.length, 1);
    get('confirmDelete').checked = true;
    get('confirmDelete').change();
    get('deleteHabit').click();

    const payload = JSON.parse(requests[1].options.body);
    assert.equal(requests[1].url, '/api/delete');
    assert.equal(payload.id, 'ah');
    assert.equal(payload.confirmed, true);
    assert.equal(payload.expectedRevision, snapshot.revision);
});

test('Um cartão reúne vagas do mesmo hábito e exibe duas de três sessões', async () => {
    const { get, respond, snapshot } = panel();
    const habit = { id: 'a', title: 'Academia' };
    const slots = [1, 2, 3].map(position => ({
        id: String(position), position, date: position === 3 ? null : snapshot.day, isCompleted: position < 3
    }));
    const items = slots.slice(0, 2).map(slot => ({
        occurrenceId: slot.id, habitId: habit.id, kind: 'slot', isCompleted: true,
        title: habit.title, creditDay: snapshot.day, validSequences: [1]
    }));
    await respond(0, { ...snapshot, items, habits: [habit], goals: [{ ...habit, slots }] });

    const cards = get('items').children;
    assert.equal(cards.length, 1);
    assert.equal(cards[0].children[0].children[0].textContent, 'Academia · 2 de 3 sessões');
});

test('Ordenar manualmente e alternar para categoria preserva a ordem escolhida', async () => {
    const { get, requests, respond, snapshot } = panel();
    const habits = ['Ler', 'Correr'].map(title => ({ title, id: title }));
    const items = habits.map(habit => ({
        occurrenceId: habit.id, habitId: habit.id, title: habit.title,
        kind: 'daily', isCompleted: false, creditDay: null, validSequences: []
    }));
    await respond(0, { ...snapshot, items, habits });
    function organize(mode) {
        get('order').value = mode;
        get('order').change();
    }
    organize('manual');
    const first = get('items').children[0];
    first.children[0].children.find(child => child.textContent === 'Descer').click();
    organize('category');
    organize('manual');

    const content = get('items').children[0].children[0];
    const label = content.children.find(child => child.className === 'row');
    assert.equal(label.children.at(-1).textContent, 'Correr');
    assert.equal(requests.length, 1);
});

for (const completed of ['final', 'grupo']) {
    test('Subir troca os pendentes visíveis e preserva a posição manual do concluído em ' + completed, async () => {
        const { get, respond, snapshot, localStorage } = panel({ order: 'manual', completed });
        const habits = ['Ler', 'Piano', 'Correr'].map(title => ({ id: title, title }));
        const items = habits.map(habit => ({
            occurrenceId: habit.id, habitId: habit.id, title: habit.title,
            kind: 'daily', isCompleted: habit.id === 'Piano', creditDay: null, validSequences: []
        }));
        await respond(0, { ...snapshot, habits, items });

        const runner = get('items').children[1].children[0];
        runner.children.find(child => child.textContent === 'Subir').click();

        const saved = JSON.parse(localStorage.getItem('orbit.visual'));
        assert.deepEqual(saved.ids, ['Correr', 'Piano', 'Ler']);
    });
}

test('Trocar a geração retira IDs apagados da ordem visual', async () => {
    const { get, requests, respond, snapshot, localStorage, window } = panel();
    const habits = ['a', 'b'].map(id => ({ id, title: id }));
    const items = habits.map(habit => ({
        occurrenceId: habit.id, habitId: habit.id, title: habit.title,
        kind: 'daily', isCompleted: false, creditDay: null, validSequences: []
    }));
    await respond(0, { ...snapshot, habits, items });
    get('order').value = 'manual';
    get('order').change();
    get('items').children[0].children[0].children.at(-1).click();
    window.focus();
    await respond(requests.length - 1, { ...snapshot, generation: 'new', habits: [habits[1]] });

    assert.deepEqual(JSON.parse(localStorage.getItem('orbit.visual')).ids, ['b']);
});

test('Seleção pelo calendário aguarda escrita e evita pedir o mapa do dia antigo', async () => {
    const { get, requests, respond, snapshot, window } = panel();
    const calls = [];
    window.orbitCalendar = (data, view, selectDay) => calls.push({ data, view, selectDay });
    await respond(0, snapshot);
    get('newHabit').click();
    get('title').value = 'Ler';
    get('create').submit({ preventDefault() {} });

    calls[0].selectDay('2028-03-01');
    assert.equal(get('day').value, snapshot.day);
    await respond(1, { generation: 'a', revision: 13 });
    await respond(2, { ...snapshot, revision: 13 });
    calls[1].selectDay('2028-03-01');
    assert.equal(calls.length, 2);
    assert.equal(requests[3].url, '/api/days/2028-03-01');
});
