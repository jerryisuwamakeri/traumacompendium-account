/**
 * Asking to speak to somebody.
 *
 * The one screen where the app offers a person rather than a page, so
 * it is written to be refusable at every step. The note is optional and
 * says so twice. Nothing promises a speed we cannot keep. And the
 * closed state is a plain sentence rather than a hidden button, because
 * somebody who worked up to asking deserves to be told why not, not to
 * find the door quietly missing.
 */

import { api, ApiError } from '../api.js';
import { t, LANGUAGES, locale } from '../i18n.js';
import { icon } from '../icons.js';
import { go } from '../router.js';
import {
    h, clear, toast, spinner, problem, field,
    confirmDialog, applyFieldErrors, page, pageHead,
} from '../ui.js';

/* ------------------------------------------------------------------ */
/* The card on the profile screen                                      */

/**
 * Shown only when somebody is free to answer.
 *
 * Drawn after the screen rather than before it: the profile should not
 * wait on this, and a card that appears a moment late is better than a
 * page that arrives a moment slow.
 */
export function consultCard() {
    const card = h('section.card', { hidden: true });

    void api.get('/consultations')
        .then((data) => {
            if (!data) return;

            const asked = Boolean(data.request);

            if (!data.available && !asked) return;

            clear(card).appendChild(h('div', {},
                h('h2', { text: t('consult.title') }),
                h('p', { text: asked ? t('consult.sentBody') : t('consult.cardBody') }),
                h('button.btn.btn--quiet', {
                    type: 'button',
                    onclick: () => go('/consult'),
                }, icon('chat'), h('span', {
                    text: asked ? t('consult.sentTitle') : t('consult.title'),
                }))));

            card.hidden = false;
        })
        .catch(() => {
            // Offline, or the endpoint is not there yet. The profile is
            // not the place to explain either.
        });

    return card;
}

/* ------------------------------------------------------------------ */
/* The screen                                                          */

export async function consult(host) {
    clear(host).appendChild(spinner());

    let state;

    try {
        state = await api.get('/consultations');
    } catch (err) {
        clear(host).appendChild(page(problem(err, () => consult(host))));

        return;
    }

    if (state.request) {
        draw(host, waiting(host, state.request));

        return;
    }

    if (!state.available) {
        draw(host, closed());

        return;
    }

    draw(host, form(host));
}

function draw(host, ...body) {
    clear(host).appendChild(page(
        pageHead(t('consult.title'), t('consult.lede')),
        ...body,
        h('p.quiet', { text: t('consult.notTherapy') })));
}

/* ------------------------------------------------------------------ */

function closed() {
    return h('section.card', {},
        h('h2', { text: t('consult.closedTitle') }),
        h('p', { text: t('consult.closedBody') }));
}

function waiting(host, request) {
    const card = h('section.card', {},
        h('h2', { text: t('consult.sentTitle') }),
        h('p', { text: t('consult.sentBody') }));

    if (request.write_to) {
        card.appendChild(h('p.quiet', {},
            h('span', { text: `${t('consult.willWriteTo')} ` }),
            h('strong', { text: request.write_to })));
    }

    card.appendChild(h('button.btn.btn--quiet', {
        type: 'button',
        text: t('consult.withdraw'),
        onclick: async () => {
            const ok = await confirmDialog({
                title: t('consult.withdrawTitle'),
                body: t('consult.withdrawBody'),
                confirmLabel: t('consult.withdraw'),
                tone: 'amber',
            });

            if (!ok) return;

            try {
                await api.del(`/consultations/${encodeURIComponent(request.id)}`);
                toast(t('consult.withdrawn'));
                await consult(host);
            } catch (err) {
                toast(err.message, 'bad');
            }
        },
    }));

    return card;
}

/* ------------------------------------------------------------------ */

function choice(name, label, options, selected) {
    const select = h('select', { id: `f-${name}`, name },
        ...options.map((o) => h('option', {
            value: o.value,
            selected: o.value === selected,
            text: o.label,
        })));

    const wrap = h('div.field', {},
        h('label', { for: `f-${name}`, text: label }),
        select);

    wrap.input = select;
    wrap.setError = () => {};

    return wrap;
}

function form(host) {
    const language = choice('preferred_language', t('consult.language'),
        LANGUAGES.map((l) => ({ value: l.code, label: l.native })), locale());

    const gender = choice('preferred_gender', t('consult.gender'), [
        { value: 'any', label: t('consult.any') },
        { value: 'woman', label: t('consult.woman') },
        { value: 'man', label: t('consult.man') },
    ], 'any');

    const best = choice('best_time', t('consult.time'), [
        { value: 'any', label: t('consult.timeAny') },
        { value: 'morning', label: t('consult.morning') },
        { value: 'afternoon', label: t('consult.afternoon') },
        { value: 'evening', label: t('consult.evening') },
    ], 'any');

    // Never required, and the hint says so in every language. See the
    // note in tools/add-consult-keys.py.
    const note = field('note', t('consult.note'), {
        multiline: true,
        rows: 5,
        maxlength: 1500,
        hint: t('consult.noteHint'),
    });

    const email = field('contact_email', t('consult.email'), {
        type: 'email',
        autocomplete: 'email',
        maxlength: 255,
        hint: t('consult.emailHint'),
    });

    const button = h('button.btn.btn--amber.btn--full', {
        type: 'submit',
        text: t('consult.send'),
    });

    const fields = [note, email];

    const el = h('form.card', {
        onsubmit: async (e) => {
            e.preventDefault();
            button.disabled = true;

            try {
                await api.post('/consultations', {
                    preferred_language: language.input.value,
                    preferred_gender: gender.input.value,
                    best_time: best.input.value,
                    note: note.input.value.trim() || null,
                    contact_email: email.input.value.trim() || null,
                });

                await consult(host);
                toast(t('consult.sentTitle'));
            } catch (err) {
                button.disabled = false;

                if (err instanceof ApiError) applyFieldErrors(fields, err);

                toast(err.message, 'bad');
            }
        },
    }, language, gender, best, note, email, button);

    return el;
}
