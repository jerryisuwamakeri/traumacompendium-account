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
            el[key] = value;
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
    const input = h(props.multiline ? 'textarea' : 'input', {
        id,
        name,
        type: props.type || 'text',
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
                h(`button.btn.btn--${tone}`, {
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
