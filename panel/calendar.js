'use strict';

(() => {
    const labels = {
        unknown: 'Cobertura desconhecida',
        future: 'Futuro',
        rest: 'Descanso',
        active_rest: 'Descanso ativo',
        empty: 'Sem créditos',
        partial: 'Em andamento',
        complete: 'Plano completo',
        golden: 'Golden Day'
    };
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    let request = 0;
    let selectedYear;
    let comparisonYear;
    let selectedMonth;
    let lastDay;
    let lastView;

    function intensity(day) {
        return 100 * day.progress;
    }

    function describe(day) {
        const date = day.day.split('-').reverse().join('/');
        const title = date + ' · ' + labels[day.status];
        if (day.progress === null) return title;
        const { completed, planned, bonus } = day.totals;
        return title + ' · ' + completed + ' de ' + planned + ' · '
            + Math.round(intensity(day)) + '% · ' + bonus + ' bônus';
    }

    function known(day) {
        return day.status !== 'unknown' && day.status !== 'future';
    }

    function summarize(days) {
        const result = { elapsed: 0, known: 0, credits: 0, planned: 0, golden: 0, bonus: 0 };
        for (const day of days) {
            if (day.status !== 'future') result.elapsed++;
            if (!known(day)) continue;
            result.known++;
            result.credits += day.totals.completed;
            result.planned += day.totals.planned;
            result.bonus += day.totals.bonus;
            if (day.status === 'golden') result.golden++;
        }
        return result;
    }

    function compare(days, other) {
        // O mesmo índice apontaria para datas diferentes após 29 de fevereiro.
        const dates = new Map(other.filter(known).map(day => [day.day.slice(5), day]));
        const pairs = days.filter(day => known(day) && dates.has(day.day.slice(5)));
        return {
            pairs: pairs.length,
            first: summarize(pairs),
            second: summarize(pairs.map(day => dates.get(day.day.slice(5))))
        };
    }

    function node(tag, text, className) {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    function rate(summary) {
        if (!summary.planned) return 'sem plano medido';
        return Math.round(100 * summary.credits / summary.planned) + '%';
    }

    function coverage(year, result) {
        const parts = [year + ' · Cobertura ' + result.known + '/' + result.elapsed + ' dias decorridos'];
        if (result.known) {
            parts.push(rate(result), result.credits + '/' + result.planned + ' créditos',
                result.bonus + ' bônus', result.golden + ' dias dourados');
        }
        return node('p', parts.join(' · '), 'map-summary');
    }

    function swatch(element, status, value) {
        element.dataset.state = status;
        if (status === 'partial') element.style.setProperty('--amount', value + '%');
    }

    function legend() {
        const list = node('div', '', 'map-key');
        for (const [status, label] of Object.entries(labels)) {
            const entry = node('span', label);
            const color = node('i');
            swatch(color, status, 55);
            entry.prepend(color);
            list.append(entry);
        }
        return list;
    }

    function grid(days, selected, selectDay, compact) {
        const container = node('div', '', compact ? 'month-grid compact' : 'month-grid');
        for (const weekday of 'DSTQQSS') {
            const header = node('span', weekday);
            header.setAttribute('aria-hidden', 'true');
            container.append(header);
        }
        for (const day of days) {
            const button = node('button', day.day.slice(-2));
            button.title = describe(day);
            button.setAttribute('aria-label', button.title);
            if (day.day === selected) button.setAttribute('aria-current', 'date');
            if (day === days[0]) button.style.gridColumnStart = new Date(day.day).getUTCDay() + 1;
            swatch(button, day.status, intensity(day));
            button.addEventListener('click', () => selectDay(day.day));
            container.append(button);
        }
        return container;
    }

    function nextIndex(key, index, length) {
        const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
        if (!Object.hasOwn(move, key)) return;
        return Math.max(0, Math.min(length - 1, index + move[key]));
    }

    function enableKeyboard(content) {
        // Uma parada de Tab para o mapa todo. As setas atravessam também a virada do mês.
        const buttons = Array.from(content.querySelectorAll('.month-grid button'));
        const active = content.querySelector('[aria-current=date]') ?? buttons[0];
        const description = node('p', active.title, 'map-summary');
        content.append(description);
        for (const button of buttons) button.tabIndex = button === active ? 0 : -1;
        content.addEventListener('focusin', event => {
            if (!buttons.includes(event.target)) return;
            content.querySelector('button[tabindex="0"]').tabIndex = -1;
            event.target.tabIndex = 0;
            description.textContent = event.target.title;
        });
        content.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (!event.repeat) event.target.click();
                return;
            }
            const index = nextIndex(event.key, buttons.indexOf(event.target), buttons.length);
            if (index === undefined) return;
            event.preventDefault();
            buttons[index].focus();
        });
    }

    function yearField(title, value, change) {
        const label = node('label', title + ' ');
        const input = node('input');
        input.type = 'number';
        input.min = 1000;
        input.max = 9998;
        input.value = value;
        input.required = true;
        input.addEventListener('change', () => {
            if (input.reportValidity()) change(input.valueAsNumber);
        });
        label.append(input);
        return label;
    }

    async function fetchYear(year, current) {
        const response = await fetch('/api/years/' + year, { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (result.generation !== current.generation || result.revision !== current.revision
            || Number(result.year) !== year || !Array.isArray(result.days)) throw new Error();
        return result.days;
    }

    function monthDays(days, month) {
        return days.filter(day => Number(day.day.slice(5, 7)) === month);
    }

    function showStatistics(root, days, other, current, selectDay) {
        const comparison = compare(days, other);
        root.append(coverage(selectedYear, summarize(days)), coverage(comparisonYear, summarize(other)));
        let detail = 'Nenhuma data com cobertura em ambos os anos.';
        if (comparison.pairs) {
            detail = comparison.pairs + ' datas em comum · ' + selectedYear + ' '
                + rate(comparison.first) + ' × ' + comparisonYear + ' ' + rate(comparison.second);
        }
        root.append(node('p', detail));
        const year = node('div', '', 'year-grid');
        months.forEach((title, index) => {
            const month = node('div');
            month.append(node('h3', title), grid(monthDays(days, index + 1), current.day, selectDay, false));
            year.append(month);
        });
        root.append(year, legend());
    }

    async function render(current, view, selectDay) {
        const ticket = ++request;
        const id = { home: 'miniMap', statistics: 'statistics', calendar: 'calendar' }[view];
        if (!id || !current) return;
        const root = document.getElementById(id);
        if (!root) return;
        if (current.day !== lastDay || view !== lastView) {
            lastDay = current.day;
            lastView = view;
            selectedYear = Number(lastDay.slice(0, 4));
            comparisonYear = selectedYear - 1;
            selectedMonth = Number(lastDay.slice(5, 7));
        }
        const refresh = () => render(current, view, selectDay);
        const tools = node('div', '', 'map-tools');
        const annual = view === 'statistics';
        if (annual) {
            tools.append(yearField('Ano', selectedYear, value => {
                selectedYear = value;
                refresh();
            }), yearField('Comparar com', comparisonYear, value => {
                comparisonYear = value;
                refresh();
            }));
        } else {
            const title = months[selectedMonth - 1] + ' · ' + selectedYear;
            tools.append(node('h2', title));
            for (const direction of [-1, 1]) {
                const arrow = node('button', direction < 0 ? '‹' : '›');
                arrow.setAttribute('aria-label', direction < 0 ? 'Mês anterior' : 'Próximo mês');
                arrow.addEventListener('click', () => {
                    const date = new Date(Date.UTC(selectedYear, selectedMonth - 1 + direction, 1));
                    selectedYear = date.getUTCFullYear();
                    selectedMonth = date.getUTCMonth() + 1;
                    refresh();
                });
                tools.append(arrow);
            }
        }
        const content = node('div', 'Buscando calendário…');
        root.replaceChildren(tools, content);
        try {
            const queries = [fetchYear(selectedYear, current)];
            if (annual && comparisonYear !== selectedYear) queries.push(fetchYear(comparisonYear, current));
            const [days, other = days] = await Promise.all(queries);
            if (ticket !== request) return;
            content.replaceChildren();
            if (annual) {
                showStatistics(content, days, other, current, selectDay);
            } else {
                const month = monthDays(days, selectedMonth);
                content.append(grid(month, current.day, selectDay, view === 'home'));
                if (view === 'calendar') content.append(coverage(months[selectedMonth - 1], summarize(month)));
                content.append(legend());
            }
            enableKeyboard(content);
        } catch {
            if (ticket === request) content.textContent = 'Mapa indisponível. Atualize o dia para consultar novamente.';
        }
    }

    window.orbitCalendar = Object.assign(render, { describe, intensity, summarize, compare, nextIndex });
})();
