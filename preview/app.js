// Demonstração local. Recarregar a página restaura estas tarefas.
const demoYear = 2026;
const demoDay = new Date(demoYear, 11, 19);
const tasks = [
    { title: 'Treino de força', project: 'Saúde', time: '07:00', isCompleted: true },
    { title: 'Estudar JavaScript', project: 'Estudos', time: '09:30', isCompleted: true },
    { title: 'Ler 20 páginas', project: 'Pessoal', time: '14:00', isCompleted: true },
    { title: 'Revisar o projeto Orbit', project: 'Estudos', time: '19:00', isCompleted: false },
    { title: 'Meditar por 10 minutos', project: 'Saúde', time: '21:00', isCompleted: false, isBonus: true }
].map(task => ({ isBonus: false, ...task, hasCredit: task.isCompleted }));

let pendingOnly = false;

// Cálculos independentes da interface
function calculateTaskTotals(tasks) {
    const plannedTasks = tasks.filter(task => !task.isBonus);
    return {
        completed: plannedTasks.filter(task => task.hasCredit).length,
        planned: plannedTasks.length,
        bonus: tasks.filter(task => task.isBonus && task.hasCredit).length
    };
}

function isGolden({ completed, planned, bonus }) {
    return completed === planned && bonus > 0;
}

function percentage({ completed, planned }) {
    return Math.round(100 * completed / planned) + '%';
}

function generateDemoYear(year, todayTotals) {
    // Mesma sequência a cada consulta. O sorteio de bônus só ocorre com plano completo.
    let seed = year;
    function random() {
        const modulus = 2147483647;
        seed = seed * 16807 % modulus;
        return seed / modulus;
    }

    const days = [];
    const planned = 4;
    const bonusChance = 0.26;
    const activityExponent = 0.55;
    for (let index = 0; ; index++) {
        const date = new Date(year, 0, index + 1);
        if (date.getFullYear() !== year) break;

        const completed = Math.floor(Math.pow(random(), activityExponent) * (planned + 1));
        const bonus = completed === planned && random() < bonusChance ? 1 : 0;
        const today = date.getTime() === demoDay.getTime();
        const totals = today ? todayTotals : { planned, completed, bonus };
        days.push({ date, today, future: date > demoDay, totals });
    }
    return days;
}

function calculateYearStatistics(days) {
    const summary = { completed: 0, planned: 0, goldenDays: 0, activeDays: 0 };
    for (const { future, totals } of days) {
        if (future) continue;
        summary.completed += totals.completed;
        summary.planned += totals.planned;
        if (isGolden(totals)) summary.goldenDays++;
        if (totals.completed + totals.bonus > 0) summary.activeDays++;
    }
    return summary;
}

function progressMessage(totals) {
    if (isGolden(totals)) return '✦ Golden Day! Você superou o plano de hoje.';
    if (totals.completed === totals.planned) return 'Plano completo! Conclua um bônus para dourar o dia.';
    return `Você cumpriu ${totals.completed} de ${totals.planned} tarefas planejadas para hoje.`;
}

function describeDay({ date, future, totals }) {
    const prefix = date.toLocaleDateString('pt-BR') + ' · ';
    if (future) return prefix + 'Futuro';

    let text = prefix + `${totals.completed}/${totals.planned} cumpridas`;
    if (totals.bonus) text += ` · ${totals.bonus} bônus`;
    if (isGolden(totals)) text += ' · Golden Day';
    return text;
}

// Recursos visuais
const iconPaths = {
    dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    tasks: 'M3 6l2 2 4-5M12 6h9M3 15l2 2 4-5M12 15h9',
    calendar: 'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18',
    check: 'M21 12a9 9 0 1 1-6-8M8 11l4 4 9-11',
    chart: 'M3 19V9M9 19V4M15 19v-7M21 19V7',
    star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
};

function icon(name) {
    return `<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor"
                    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">
                    <path d="${iconPaths[name]}"/>
                </svg>`;
}

const partialColors = ['#292a38', '#493776', '#7454b9', '#9870ea'];
const completeColor = '#c0a0ff';
const goldenColor = '#f4c35f';
const futureColor = '#1e1f29';

function dayColor({ future, totals }) {
    if (future) return futureColor;
    if (isGolden(totals)) return goldenColor;
    if (totals.completed === totals.planned) return completeColor;

    const level = Math.ceil(totals.completed / totals.planned * (partialColors.length - 1));
    return partialColors[level];
}

// Apresentação
const byId = id => document.getElementById(id);
const yearSelect = byId('year');
const grid = byId('grid');
const detail = byId('detail');
const taskList = byId('taskList');
const nav = document.querySelector('nav');

function renderLegend() {
    const key = color => `<i class="key" style="--color:${color}"></i>`;
    const scale = [...partialColors, completeColor].map(key).join('');
    byId('legend').innerHTML = '<small>Menos</small>' + scale
        + '<small>Mais</small> · ' + key(goldenColor) + '<small>Golden Day</small>';
}

function addGridLabel(text, row, column) {
    const label = document.createElement('span');
    label.textContent = text;
    label.style.gridArea = row + ' / ' + column;
    grid.append(label);
}

function addDayButton(day, row, column) {
    const cell = document.createElement('button');
    const description = describeDay(day);
    cell.className = 'cell';
    cell.style.gridArea = row + '/' + column;
    cell.style.setProperty('--color', dayColor(day));
    if (day.today) cell.classList.add('today');
    cell.title = description;
    cell.setAttribute('aria-label', description);

    function showDetails() {
        detail.textContent = description;
    }

    cell.addEventListener('click', showDetails);
    cell.addEventListener('focus', showDetails);
    cell.addEventListener('mouseenter', showDetails);
    grid.append(cell);
}

function renderCalendar(days) {
    const weekLength = 7;
    const mondayOffset = (days[0].date.getDay() + 6) % weekLength;
    const columns = Math.ceil((mondayOffset + days.length) / weekLength);
    grid.style.gridTemplateColumns = `30px repeat(${columns},1fr)`;
    grid.replaceChildren();

    const months = 'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ');
    const weekdays = ['Seg', 'Qua', 'Sex', 'Dom'];
    weekdays.forEach((label, index) => addGridLabel(label, 2 + index * 2, 1));

    // A primeira linha e a primeira coluna recebem os rótulos.
    days.forEach((day, index) => {
        const position = mondayOffset + index;
        const column = 2 + Math.floor(position / weekLength);
        const row = 2 + position % weekLength;
        if (day.date.getDate() === 1) addGridLabel(months[day.date.getMonth()], 1, column);
        addDayButton(day, row, column);
    });
}

function renderSummary(year, summary) {
    detail.textContent = `${summary.activeDays} dias com atividade em ${year}`;
    byId('titleYear').textContent = 'Resumo de ' + year;
    byId('compare').textContent = year === demoYear ? 'Até 19 dez' : 'Ano completo';

    const metrics = [
        { title: 'Obrigações cumpridas', symbol: 'check', value: summary.completed },
        { title: 'Cumprimento', symbol: 'chart', value: percentage(summary) },
        { title: 'Dias dourados', symbol: 'star', value: summary.goldenDays }
    ];

    byId('stats').innerHTML = metrics.map(({ title, symbol, value }) => {
        const color = symbol === 'star' ? 'gold' : 'accent';
        return `<div class="metric"><i class="${color}">${icon(symbol)}</i>${title}<b>${value}</b></div>`;
    }).join('');
}

function renderYear(totals) {
    const year = Number(yearSelect.value);
    const days = generateDemoYear(year, totals);
    renderCalendar(days);
    renderSummary(year, calculateYearStatistics(days));
}

function renderDailyProgress(totals) {
    const progress = percentage(totals);
    byId('bar').style.width = progress;
    byId('pct').textContent = progress;
    byId('pct').className = isGolden(totals) ? 'gold' : '';
    byId('count').textContent = ` · ${totals.completed}/${totals.planned}`;
    byId('message').textContent = progressMessage(totals);
}

function createTaskRow(task) {
    const row = document.createElement('label');
    row.className = 'task';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.isCompleted;
    checkbox.addEventListener('change', () => toggleTask(task, checkbox.checked));

    const title = document.createElement('span');
    const reopened = task.hasCredit && !task.isCompleted;
    title.textContent = task.title + (reopened ? ' · Reaberta' : '');

    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.textContent = task.isBonus ? '✦ Bônus' : task.project;
    if (task.isBonus) tag.classList.add('bonus');
    else if (task.project === 'Saúde') tag.classList.add('health');

    const time = document.createElement('small');
    time.textContent = task.time;
    row.append(checkbox, title, tag, time);
    return row;
}

function renderTaskList() {
    byId('filter').textContent = pendingOnly ? 'Ver todas' : 'Só pendentes';
    taskList.replaceChildren();
    for (const task of tasks) {
        if (pendingOnly && task.isCompleted) continue;
        taskList.append(createTaskRow(task));
    }
    if (!taskList.children.length) taskList.textContent = 'Tudo em dia!';
}

function render() {
    const totals = calculateTaskTotals(tasks);
    renderDailyProgress(totals);
    renderTaskList();
    renderYear(totals);
}

// Eventos
function toggleTask(task, checked) {
    task.isCompleted = checked;
    // Reabrir mantém o crédito histórico, inclusive para bônus.
    if (checked) task.hasCredit = true;
    yearSelect.value = String(demoYear);
    render();
}

function createTask(event) {
    event.preventDefault();
    tasks.push({
        title: byId('taskName').value.trim(),
        project: byId('project').value,
        time: byId('hour').value,
        isCompleted: false,
        isBonus: byId('kind').value === 'Bônus',
        hasCredit: false
    });
    byId('newTask').close();
    event.currentTarget.reset();
    nav.querySelector('[data-view="tasks"]').click();
    render();
}

function selectView(button) {
    for (const item of nav.children) {
        item.classList.toggle('on', item === button);
    }
    const view = button.dataset.view;
    byId('calendar').hidden = view === 'tasks';
    byId('lower').hidden = view === 'calendar';
    byId('hero').hidden = view === 'calendar';
}

function initializeNavigation() {
    const views = { dashboard: 'Painel', tasks: 'Tarefas', calendar: 'Calendário' };
    for (const [view, label] of Object.entries(views)) {
        const button = document.createElement('button');
        button.dataset.view = view;
        button.innerHTML = icon(view) + label;
        button.addEventListener('click', () => selectView(button));
        nav.append(button);
    }
    selectView(nav.firstElementChild);
}

byId('filter').addEventListener('click', () => {
    pendingOnly = !pendingOnly;
    render();
});
yearSelect.addEventListener('change', () => renderYear(calculateTaskTotals(tasks)));
byId('openTask').addEventListener('click', () => byId('newTask').showModal());
byId('closeTask').addEventListener('click', () => byId('newTask').close());
byId('form').addEventListener('submit', createTask);

renderLegend();
initializeNavigation();
render();
