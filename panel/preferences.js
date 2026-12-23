'use strict';

window.OrbitPreferences = (() => {
    const palettes = {
        mint: {
            dark: { ink: '#75d6bb', base: '#101119', card: '#1a1b28', line: '#303145' },
            light: { ink: '#176c58', base: '#f3f6f6', card: '#ffffff', line: '#d8dfe2' }
        },
        violet: {
            dark: { ink: '#bba1ff', base: '#151124', card: '#241e38', line: '#453b60' },
            light: { ink: '#6542ac', base: '#f6f4fc', card: '#ffffff', line: '#ddd7ef' }
        }
    };
    const fields = {
        card: 'Superfície',
        ink: 'Destaque',
        done: 'Conclusão',
        scale: 'Escala de progresso',
        gold: 'Dourado'
    };
    const choices = {
        completed: { original: 'Ordem original', final: 'Ao final', grupo: 'Grupo recolhível' },
        map: { visible: 'Visível', collapsed: 'Recolhido', hidden: 'Oculto' }
    };

    function normalize(input) {
        const saved = input ?? {};
        const colors = {};
        for (const key of Object.keys(fields)) {
            const value = saved.colors?.[key];
            if (typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)) colors[key] = value;
        }
        return {
            ...saved,
            ids: Array.isArray(saved.ids) ? saved.ids.filter(id => typeof id === 'string') : [],
            order: ['manual', 'list', 'time', 'category'].includes(saved.order) ? saved.order : 'list',
            theme: ['dark', 'light'].includes(saved.theme) ? saved.theme : 'auto',
            palette: saved.palette === 'violet' ? 'violet' : 'mint',
            completed: Object.hasOwn(choices.completed, saved.completed) ? saved.completed : 'original',
            map: Object.hasOwn(choices.map, saved.map) ? saved.map : 'visible',
            colors
        };
    }

    function foreground(hex) {
        const channels = hex.slice(1).match(/../g).map(pair => {
            const value = parseInt(pair, 16) / 255;
            if (value <= 0.04045) return value / 12.92;
            return ((value + 0.055) / 1.055) ** 2.4;
        });
        const [red, green, blue] = channels;
        const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
        // Escolher o maior contraste WCAG entre preto e branco.
        return (luminance + 0.05) ** 2 >= 0.05 * 1.05 ? '#000000' : '#ffffff';
    }

    // Reproduz a interpolação sRGB usada no fundo das células do mês.
    function cellText(colors, amount) {
        const fraction = amount / 100;
        const channels = [1, 3, 5].map(offset => {
            const base = parseInt(colors.neutral.slice(offset, offset + 2), 16);
            const scale = parseInt(colors.scale.slice(offset, offset + 2), 16);
            return Math.round(base + (scale - base) * fraction).toString(16).padStart(2, '0');
        });
        return foreground('#' + channels.join(''));
    }

    let currentColors;

    function updateCell(cell) {
        const amount = parseFloat(cell.style.getPropertyValue('--amount'));
        cell.style.setProperty('--cell-text', cellText(currentColors, amount));
    }

    function tokens(input, dark) {
        const { palette, colors } = normalize(input);
        const defaults = palettes[palette][dark ? 'dark' : 'light'];
        const result = {
            ...defaults,
            text: dark ? '#f5f3ff' : '#1d1a2d',
            muted: dark ? '#c1bfd5' : '#58546a',
            done: defaults.ink,
            scale: defaults.ink,
            gold: '#edc76a',
            ...colors
        };
        if (colors.card) {
            result.base = colors.card;
            result.text = foreground(colors.card);
            result.muted = result.text;
            result.line = result.text;
        }
        result.surface = result.card;
        result.border = result.line;
        result.neutral = defaults.line;
        result['on-neutral'] = foreground(result.neutral);
        for (const name of ['ink', 'done', 'scale', 'gold']) {
            result['on-' + name] = foreground(result[name]);
        }
        return result;
    }

    const controls = {};
    const byId = id => document.getElementById(id);

    function apply(input) {
        const visual = normalize(input);
        const dark = visual.theme === 'dark'
            || (visual.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const style = byId('orbit').style;
        const colors = tokens(visual, dark);
        currentColors = colors;
        document.querySelectorAll('.month-grid [data-state=partial]').forEach(updateCell);
        for (const [key, value] of Object.entries(colors)) {
            style.setProperty('--' + key, value);
        }
        for (const [key, control] of Object.entries(controls)) {
            control.value = colors[key] ?? visual[key];
        }
    }

    function mount(read, save) {
        const settings = byId('preferences');
        const palette = byId('palette');
        controls.palette = palette;
        palette.addEventListener('change', () => {
            read().palette = palette.value;
            save();
        });

        function addControl(key, title, control) {
            const label = document.createElement('label');
            label.append(title, control);
            control.id = 'pref-' + key;
            controls[key] = control;
            settings.append(label);
        }

        for (const [key, title] of Object.entries({ map: 'Mapa anual', completed: 'Concluídos' })) {
            const select = document.createElement('select');
            for (const [value, text] of Object.entries(choices[key])) {
                select.add(new Option(text, value));
            }
            addControl(key, title, select);
            select.addEventListener('change', () => {
                read()[key] = select.value;
                save();
            });
        }

        const help = document.createElement('p');
        help.textContent = 'Prévia ao vivo. As cores individuais prevalecem sobre a paleta.';
        settings.append(help);
        for (const [key, title] of Object.entries(fields)) {
            const input = document.createElement('input');
            input.type = 'color';
            addControl(key, title, input);
            input.addEventListener('input', () => {
                const visual = read();
                visual.colors = { ...visual.colors, [key]: input.value };
                apply(visual);
            });
            input.addEventListener('change', save);
        }

        const reset = document.createElement('button');
        reset.type = 'button';
        reset.textContent = 'Restaurar cores da paleta';
        reset.addEventListener('click', () => {
            read().colors = {};
            save();
        });
        settings.append(reset);
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => apply(read()));
        apply(read());
    }

    return { normalize, tokens, foreground, cellText, updateCell, apply, mount };
})();
