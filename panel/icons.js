'use strict';

const OrbitIcons = (() => {
    const categories = {
        Estudos: ['book-open', 'brain', 'code', 'laptop', 'graduation-cap', 'pen-line', 'notebook', 'briefcase'],
        Saúde: ['heart', 'activity', 'dumbbell', 'bike', 'footprints', 'moon', 'bed', 'droplet', 'apple', 'carrot'],
        Rotina: ['coffee', 'utensils', 'leaf', 'sprout', 'trees', 'sun', 'house', 'shirt', 'brush', 'wallet', 'target', 'clock'],
        Lazer: ['music', 'guitar', 'headphones', 'gamepad-2', 'palette', 'camera', 'paw-print', 'star', 'orbit', 'smile']
    };
    const emoji = {
        Estudos: { '📚': 'leitura', '🧠': 'estudo', '💻': 'programação', '✍️': 'diário' },
        Saúde: { '💧': 'água', '🏃': 'corrida', '🧘': 'meditação', '🏋️': 'treino', '🌙': 'sono', '🦷': 'saúde', '🚲': 'bicicleta' },
        Rotina: { '🌿': 'caminhada', '🪴': 'plantas', '🍎': 'alimentação', '☕': 'café', '🧹': 'limpeza', '🎯': 'meta' },
        Lazer: { '🎸': 'música', '🎨': 'pintura', '🎧': 'áudio', '📷': 'foto', '🐾': 'pets', '🪐': 'planeta', '🧩': 'jogo', '💜': 'coração' }
    };
    const field = id => document.getElementById(id);
    let catalog = {};
    let choose;
    let unavailable = false;

    function normalize(text) {
        return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    }

    function matches(name, query) {
        return normalize(name).includes(normalize(query.trim()));
    }

    function source(value, allowed = catalog) {
        const id = /^lucide:([a-z0-9-]+)$/.exec(value)?.[1];
        if (!id || !Object.hasOwn(allowed, id)) return null;
        return './assets/lucide/' + id + '.svg';
    }

    function paint(target, value) {
        target.textContent = value || '●';
        const url = source(value);
        if (url) {
            const image = document.createElement('img');
            image.alt = '';
            image.src = url;
            target.replaceChildren(image);
        } else if (value?.startsWith('lucide:') && loading) {
            loading.then(() => {
                if (source(value) && target.textContent === value) paint(target, value);
            });
        }
    }

    function addOption(root, value, name, kind) {
        const button = document.createElement('button');
        button.title = kind + ' · ' + name;
        button.setAttribute('aria-label', button.title);
        paint(button, value);
        button.addEventListener('click', () => select(value));
        root.append(button);
    }

    function render() {
        const root = field('icons');
        const category = field('iconCategory').value;
        const query = field('iconSearch').value;
        root.replaceChildren();
        const groups = category ? [category] : Object.keys(categories);
        for (const group of groups) {
            for (const id of categories[group]) {
                const name = catalog[id];
                if (name && matches(name, query)) addOption(root, 'lucide:' + id, name, 'Lucide');
            }
        }
        for (const group of groups) {
            for (const [symbol, name] of Object.entries(emoji[group])) {
                if (matches(name, query)) addOption(root, symbol, name, 'Emoji');
            }
        }
        const notice = field('iconNotice');
        notice.textContent = root.childElementCount + ' opções';
        if (unavailable) notice.textContent += ' · Catálogo Lucide indisponível.';
    }

    function select(value) {
        field('picker').close();
        choose(value);
    }

    function pick(value, callback) {
        choose = callback;
        field('iconSearch').value = '';
        field('iconCategory').value = '';
        field('symbol').value = source(value) ? '' : value;
        render();
        field('picker').showModal();
    }

    function refresh() {
        paint(field('iconPreview'), field('icon').value);
    }

    async function initialize() {
        field('pickIcon').addEventListener('click', () => {
            pick(field('icon').value, value => {
                field('icon').value = value;
                refresh();
            });
        });
        field('closePicker').addEventListener('click', () => field('picker').close());
        field('iconSearch').addEventListener('input', render);
        field('iconCategory').addEventListener('change', render);
        field('customIcon').addEventListener('submit', event => {
            event.preventDefault();
            const symbol = field('symbol').value.trim();
            if (symbol) select(symbol);
        });
        try {
            const response = await fetch('./assets/lucide/catalog.json');
            if (!response.ok) throw new Error();
            catalog = await response.json();
        } catch {
            unavailable = true;
        }
        if (field('picker').open) render();
    }

    const loading = typeof document === 'undefined' ? null : initialize();
    return { paint, pick, refresh, matches, source };
})();

if (typeof window !== "undefined") window.OrbitIcons = OrbitIcons;
