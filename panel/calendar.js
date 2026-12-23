'use strict';

(() => {
    const labels = {
        unknown: 'Sem dados suficientes',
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
    let focusAfterSelection;
    let mapSize;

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
            const button = node('button', String(Number(day.day.slice(-2))));
            button.title = describe(day);
            button.setAttribute('aria-label', button.title);
            if (day.day === selected) button.setAttribute('aria-current', 'date');
            if (day === days[0]) button.style.gridColumnStart = new Date(day.day).getUTCDay() + 1;
            swatch(button, day.status, intensity(day));
            if (day.status === 'partial') window.OrbitPreferences.updateCell(button);
            button.addEventListener('click', () => selectDay(day.day));
            container.append(button);
        }
        return container;
    }

    function annualPosition(date) {
        const current = new Date(date);
        const first = new Date(date.slice(0, 4) + '-01-01');
        const millisecondsPerDay = 86400000;
        const offset = first.getUTCDay() + (current - first) / millisecondsPerDay;
        return { row: offset % 7 + 1, column: Math.floor(offset / 7) + 1 };
    }

    function nextIndex(key, index, length, annual = false) {
        const horizontal = annual ? 7 : 1;
        const vertical = annual ? 1 : 7;
        const move = { ArrowLeft: -horizontal, ArrowRight: horizontal, ArrowUp: -vertical, ArrowDown: vertical };
        if (!Object.hasOwn(move, key)) return;
        return Math.max(0, Math.min(length - 1, index + move[key]));
    }

    function enableKeyboard(content, hint) {
        // Uma parada de Tab para o mapa todo. As setas atravessam também a virada do mês.
        const buttons = Array.from(content.querySelectorAll('button[data-state]'));
        const active = content.querySelector('[aria-current=date]') ?? buttons[0];
        const description = hint ?? node('p', active.title, 'map-summary');
        if (!hint) content.append(description);
        content.addEventListener('pointerover', event => {
            if (event.target.title) description.textContent = event.target.title;
        });
        content.addEventListener('click', event => {
            if (buttons.includes(event.target)) focusAfterSelection = hint ? 'annual' : 'month';
        }, true);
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
            const index = nextIndex(event.key, buttons.indexOf(event.target), buttons.length, Boolean(hint));
            if (index === undefined) return;
            event.preventDefault();
            buttons[index].focus();
        });
        if (focusAfterSelection === (hint ? 'annual' : 'month')) {
            focusAfterSelection = undefined;
            active.focus();
        }
    }

    function annualGrid(days, selected, selectDay) {
        const grid = node('div', '', 'annual-grid');
        grid.style.setProperty('--weeks', annualPosition(days.at(-1).day).column);
        Array.from('DSTQQSS').forEach((letter, index) => {
            const label = node('span', letter);
            label.style.gridArea = (index + 2) + ' / 1';
            grid.append(label);
        });
        for (const day of days) {
            const { row, column } = annualPosition(day.day);
            if (day.day.endsWith('-01')) {
                const month = months[Number(day.day.slice(5, 7)) - 1];
                const label = node('span', month.slice(0, 3));
                label.style.gridArea = '1 / ' + (column + 1) + ' / 2 / span 3';
                grid.append(label);
            }
            const cell = node('button');
            cell.title = describe(day);
            cell.setAttribute('aria-label', cell.title);
            if (day.day === selected) cell.setAttribute('aria-current', 'date');
            cell.style.gridArea = (row + 1) + ' / ' + (column + 1);
            swatch(cell, day.status, intensity(day));
            cell.addEventListener('click', () => selectDay(day.day));
            grid.append(cell);
        }
        return grid;
    }

    function showActivity(root, days, selected, selectDay, mode, save) {
        const heading = node('div', '', 'map-tools');
        const hint = node('small', 'Selecione um dia para ver o resumo');
        const toggle = node('button');
        const body = node('div');
        const scroll = node('div', '', 'annual-scroll');
        const scale = node('small', 'Menos ', 'map-scale');
        for (const percent of [0, 25, 50, 75, 100]) {
            const sample = node('i');
            swatch(sample, 'partial', percent);
            scale.append(sample);
        }
        scale.append(' Mais ', node('span', '◆', 'gold-key'), ' Dia dourado');
        const footer = node('div', '', 'toolbar');
        footer.append(node('small', 'Sem dados suficientes · Futuro tracejado'), scale);
        heading.append(node('b', 'Atividade em ' + selectedYear), hint, toggle);
        scroll.append(annualGrid(days, selected, selectDay));
        body.append(scroll, footer);
        root.replaceChildren(heading, body);
        function centerSelection() {
            const active = scroll.querySelector('[aria-current=date]');
            if (active) scroll.scrollLeft = active.offsetLeft - scroll.clientWidth / 2;
        }
        function expand(open) {
            body.hidden = !open;
            toggle.textContent = open ? 'Recolher' : 'Expandir';
            toggle.setAttribute('aria-expanded', String(open));
            const active = scroll.querySelector('[aria-current=date]');
            if (open && active) {
                centerSelection();
                hint.textContent = active.title;
            }
        }
        expand(mode !== 'collapsed');
        mapSize = new ResizeObserver(centerSelection);
        mapSize.observe(scroll);
        toggle.addEventListener('click', () => {
            expand(body.hidden);
            save(body.hidden ? 'collapsed' : 'visible');
        });
        enableKeyboard(scroll, hint);
    }

    const minYear = 1000;
    const maxYear = 9998;

    function adjacentMonth(year, month, direction) {
        const target = new Date(Date.UTC(year, month - 1 + direction, 1));
        if (target.getUTCFullYear() < minYear || target.getUTCFullYear() > maxYear) return null;
        return target;
    }

    function yearField(title, value, change) {
        const label = node('label', title + ' ');
        const input = node('input');
        input.type = 'number';
        input.min = minYear;
        input.max = maxYear;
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

    async function render(current, view, selectDay, mode, save) {
        mapSize?.disconnect();
        const ticket = ++request;
        const id = { home: 'miniMap', statistics: 'statistics', calendar: 'calendar' }[view];
        if (!id || !current) return;
        const root = document.getElementById(id);
        if (!root) return;
        if (current.day !== lastDay || view !== lastView) {
            lastDay = current.day;
            lastView = view;
            selectedYear = Number(lastDay.slice(0, 4));
            comparisonYear = selectedYear === minYear ? minYear + 1 : selectedYear - 1;
            selectedMonth = Number(lastDay.slice(5, 7));
        }
        const activity = view === 'home' ? document.getElementById('yearMap') : null;
        if (activity) {
            activity.hidden = mode === 'hidden';
            activity.textContent = 'Buscando atividade anual…';
        }
        const refresh = () => render(current, view, selectDay, mode, save);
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
            const title = months[selectedMonth - 1].toLowerCase() + ' de ' + selectedYear;
            tools.append(node('h2', title));
            for (const direction of [-1, 1]) {
                const arrow = node('button', direction < 0 ? '‹' : '›');
                arrow.setAttribute('aria-label', direction < 0 ? 'Mês anterior' : 'Próximo mês');
                const date = adjacentMonth(selectedYear, selectedMonth, direction);
                arrow.disabled = !date;
                arrow.addEventListener('click', () => {
                    if (!date) return;
                    if (view === 'home') {
                        focusAfterSelection = 'month';
                        selectDay(date.toISOString().slice(0, 10));
                        return;
                    }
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
                if (view === 'calendar') content.append(legend());
                if (activity && !activity.hidden) {
                    showActivity(activity, days, current.day, selectDay, mode, save);
                }
            }
            enableKeyboard(content);
        } catch {
            if (ticket !== request) return;
            content.textContent = 'Mapa indisponível. Atualize o dia para consultar novamente.';
            if (activity) activity.textContent = content.textContent;
        }
    }

    window.orbitCalendar = Object.assign(render, {
        describe, intensity, summarize, compare, nextIndex, annualPosition, adjacentMonth
    });
})();
