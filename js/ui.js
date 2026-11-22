/**
 * The pieces every screen is built from.
 *
 * No template strings and no innerHTML anywhere in this app. Every node is
 * created and every piece of text is set with textContent, so a journal
 * entry containing a less-than sign is a less-than sign and nothing else.
 */

import { t } from './i18n.js';

/** h('button.btn.btn--amber', { onclick }, 'Save') */
export function h(spec, props, ...children) {
    const [tag, ...classes] = String(spec).split('.');
    const el = document.createElement(tag || 'div');

    if (classes.length) el.className = classes.join(' ');

    for (const [key, value] of Object.entries(props || {})) {
        if (value === null || value === undefined || value === false) continue;

        if (key.startsWith('on') && typeof value === 'function') {
            el.addEventListener(key.slice(2), value);
        } else if (key === 'text') {
            el.textContent = String(value);
        } else if (key === 'html') {
            throw new Error('h() does not take html');
        } else if (key === 'dataset') {
            Object.assign(el.dataset, value);
        } else if (key === 'style') {
            if (typeof value === 'string') throw new Error('h() takes style as an object');
            for (const [prop, v] of Object.entries(value)) el.style.setProperty(prop, v);
        } else if (key in el && typeof el[key] !== 'object' && key !== 'list') {
            /*
             * A property that exists but has no setter throws here, and
             * module code is strict, so one bad key took the whole screen
             * down with it rather than one attribute. textarea.type was
             * that key: readonly, returning "textarea", while field() was
             * handing it "text". The journal would not open at all.
             */
            try {
                el[key] = value;
            } catch {
                el.setAttribute(key, String(value));
            }
        } else {
            el.setAttribute(key, value === true ? '' : String(value));
        }
    }

    for (const child of children.flat(Infinity)) {
        if (child === null || child === undefined || child === false) continue;
        el.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
    }

    return el;
}

export const clear = (el) => {
    while (el.firstChild) el.removeChild(el.firstChild);
    return el;
};

/* ----------------------------------------------------------------- */

let toastTimer = null;

export function toast(message, tone = 'info') {
    const box = document.getElementById('toast');
    if (!box) return;

    box.className = `toast toast--${tone}`;
    box.textContent = message;
    box.hidden = false;

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        box.hidden = true;
    }, tone === 'bad' ? 7000 : 4000);
}

/* ----------------------------------------------------------------- */

export function spinner(label) {
    return h('div.loading', { role: 'status' },
        h('span.loading__dot'),
        h('span.loading__dot'),
        h('span.loading__dot'),
        h('span.loading__label', { text: label || t('web.loading') }));
}

export function empty(title, body) {
    return h('div.empty', {}, h('h3', { text: title }), body ? h('p', { text: body }) : null);
}

export function problem(error, retry) {
    return h('div.problem', { role: 'alert' },
        h('h3', { text: error.offline ? t('offline.noConnection') : t('common.somethingWentWrongRetry') }),
        h('p', { text: error.message }),
        retry ? h('button.btn.btn--quiet', { type: 'button', onclick: retry, text: t('common.retry') }) : null);
}

export function field(name, label, props = {}) {
    const id = `f-${name}`;
    const multiline = Boolean(props.multiline);

    const input = h(multiline ? 'textarea' : 'input', {
        id,
        name,
        // A textarea has no settable type. Sending it one is what broke
        // the journal.
        type: multiline ? null : props.type || 'text',
        value: props.value || '',
        placeholder: props.placeholder || '',
        autocomplete: props.autocomplete || 'off',
        required: props.required || false,
        inputmode: props.inputmode || null,
        rows: props.rows || null,
        maxlength: props.maxlength || null,
    });

    const error = h('p.field__error', { id: `${id}-error`, hidden: true });

    const wrap = h('div.field', {},
        h('label', { for: id, text: label }),
        input,
        props.hint ? h('p.field__hint', { text: props.hint }) : null,
        error);

    wrap.input = input;
    wrap.setError = (message) => {
        error.textContent = message || '';
        error.hidden = !message;
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (message) input.setAttribute('aria-describedby', `${id}-error`);
    };

    return wrap;
}

/** Paints validation errors from the API onto the fields they belong to. */
export function applyFieldErrors(fields, error) {
    let first = null;

    for (const f of fields) f.setError('');

    for (const [name, messages] of Object.entries(error.fields || {})) {
        const target = fields.find((f) => f.input.name === name);
        if (!target) continue;

        target.setError(Array.isArray(messages) ? messages[0] : String(messages));
        first = first || target;
    }

    if (first) first.input.focus();

    return Boolean(first);
}

/* ----------------------------------------------------------------- */

/**
 * A question that has to be answered before something irreversible.
 *
 * A native confirm() is refused inside some embedded browsers and cannot be
 * read by a screen reader in the reader's own language, so this is a real
 * dialog. It resolves false on Escape and on the backdrop, because the
 * cautious answer should be the easy one.
 */
export function confirmDialog({ title, body, confirmLabel, tone = 'danger' }) {
    return new Promise((resolve) => {
        const dialog = h('dialog.sheet', {});

        const done = (answer) => {
            resolve(answer);
            dialog.close();
            dialog.remove();
        };

        dialog.appendChild(h('div.sheet__in', {},
            h('h2', { text: title }),
            body ? h('p', { text: body }) : null,
            h('div.sheet__actions', {},
                h('button.btn.btn--quiet', {
                    type: 'button',
                    onclick: () => done(false),
                    text: t('web.cancel'),
                }),
                h(tone === 'danger' ? 'button.btn.btn--danger' : 'button.btn.btn--amber', {
                    type: 'button',
                    onclick: () => done(true),
                    text: confirmLabel,
                }))));

        dialog.addEventListener('cancel', (e) => {
            e.preventDefault();
            done(false);
        });

        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) done(false);
        });

        document.body.appendChild(dialog);
        dialog.showModal();
    });
}

/* ----------------------------------------------------------------- */

export function formatDate(iso, withTime = false) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';

    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    if (withTime) Object.assign(opts, { hour: '2-digit', minute: '2-digit' });

    try {
        return d.toLocaleDateString(document.documentElement.lang || 'en', opts);
    } catch {
        return d.toISOString().slice(0, 10);
    }
}

/* ----------------------------------------------------------------- */

function svg(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    for (const kid of kids.flat()) if (kid) el.appendChild(kid);
    return el;
}

export { svg };

/**
 * The curved header, as CurvedHeader draws it in the app.
 *
 * A tinted block with faint concentric rings, its lower edge swept into
 * a curve. The curve is the element's own border radius, not a shape
 * painted on top: the page behind it is a gradient, so anything drawn in
 * a flat colour to fake the background leaves a visible band.
 */
export function pageHead(title, lede) {
    const rings = svg('svg', { class: 'canopy__rings', viewBox: '0 0 400 200', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' },
        svg('circle', { cx: '352', cy: '28', r: '52' }),
        svg('circle', { cx: '392', cy: '104', r: '88' }),
        svg('circle', { cx: '296', cy: '184', r: '34' }),
        svg('circle', { cx: '32', cy: '156', r: '64' }));

    return h('header.canopy', {},
        rings,
        h('div.shell', {},
            h('h1', { text: title }),
            lede ? h('p.lede', { text: lede }) : null));
}

/** A ring rather than a bar: the app measures progress in circles. */
export function progressRing(percent, label, sub) {
    const r = 28;
    const c = 2 * Math.PI * r;
    const on = Math.max(0, Math.min(100, percent));

    const ring = svg('svg', { class: 'meter__ring', viewBox: '0 0 68 68', 'aria-hidden': 'true' },
        svg('circle', { class: 'meter__track', cx: '34', cy: '34', r: String(r) }),
        svg('circle', {
            class: 'meter__fill',
            cx: '34',
            cy: '34',
            r: String(r),
            'stroke-dasharray': `${(c * on) / 100} ${c}`,
        }));

    return h('div.meter', {},
        h('div.meter__ringwrap', {}, ring, h('span.meter__pct', { text: `${Math.round(on)}%` })),
        h('div', {},
            h('p.meter__label', { text: label }),
            sub ? h('p.meter__sub', { text: sub }) : null));
}

/*
 * The five faces.
 *
 * Drawn, not emoji: an emoji is a different picture on every platform and
 * several of them are grinning, which is the wrong register for a screen
 * asking somebody how heavy today is.
 */
const MOUTHS = [
    'M10 21.5 Q15 17 20 21.5',
    'M10 20.8 Q15 18.4 20 20.8',
    'M10 20 H20',
    'M10 19.4 Q15 21.6 20 19.4',
    'M10 18.8 Q15 23 20 18.8',
];

export function moodFace(score) {
    return svg('svg', { class: 'scale__face', viewBox: '0 0 30 30', 'aria-hidden': 'true' },
        svg('circle', { cx: '15', cy: '15', r: '12.2' }),
        svg('circle', { class: 'eye', cx: '11.2', cy: '12.4', r: '1.35' }),
        svg('circle', { class: 'eye', cx: '18.8', cy: '12.4', r: '1.35' }),
        svg('path', { d: MOUTHS[Math.max(0, Math.min(4, score - 1))] }));
}

/**
 * A screen.
 *
 * The canopy is full bleed and everything else sits in the reading
 * column, so this splits the blocks rather than wrapping them all.
 */
export function page(...body) {
    const out = [];
    let column = null;

    for (const node of body.flat(Infinity)) {
        if (!node) continue;

        if (node.classList && node.classList.contains('canopy')) {
            column = null;
            out.push(node);
            continue;
        }

        if (!column) {
            column = h('div.shell', {});
            out.push(column);
        }

        column.appendChild(node);
    }

    return h('div.page', {}, ...out);
}

/** The sprout and the wordmark, for screens that have no bar above them. */
export function brandLockup() {
    const mark = svg('svg', { class: 'mark', viewBox: '0 0 32 32', 'aria-hidden': 'true' },
        svg('circle', { cx: '16', cy: '16', r: '16', fill: 'currentColor' }));

    const glyph = svg('g', {
        transform: 'translate(7.68 6.69) scale(.69333)',
        fill: 'var(--surface)',
    },
        svg('path', { d: 'M12 13.4C9.6 13.4 7 11.6 6.4 8.2c-.1-.6.4-1.1 1-1 3.4.6 5.2 3.2 5.2 5.6v.6z' }),
        svg('path', { d: 'M12 13.4c2.4 0 5-1.8 5.6-5.2.1-.6-.4-1.1-1-1-3.4.6-5.2 3.2-5.2 5.6v.6z' }),
        svg('path', {
            d: 'M12 12.6v6.2',
            stroke: 'var(--surface)',
            'stroke-width': '1.9',
            'stroke-linecap': 'round',
            fill: 'none',
        }));

    mark.appendChild(glyph);

    return h('div.lockup', {}, mark, h('span', { text: 'TraumaCompendium' }));
}
