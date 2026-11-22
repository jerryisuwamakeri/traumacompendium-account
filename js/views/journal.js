/**
 * The journal.
 *
 * Nothing written here is sent anywhere but the reader's own account, and
 * nothing on this screen says otherwise.
 */

import { api } from '../api.js';
import { t } from '../i18n.js';
import { go } from '../router.js';
import { h, clear, toast, spinner, empty, problem, field, confirmDialog, formatDate } from '../ui.js';

const PAGE = 20;

function page(...body) {
    return h('div.page', {}, h('div.shell', {}, ...body));
}

export async function list(host) {
    clear(host).appendChild(spinner(t('journal.openingYourEntry')));

    const state = { query: '', offset: 0, total: 0, items: [] };

    const results = h('div', {});

    const search = h('input.search', {
        type: 'search',
        placeholder: t('journal.searchYourEntries'),
        'aria-label': t('journal.searchYourEntries'),
    });

    let timer = null;
    search.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            state.query = search.value.trim();
            draw();
        }, 300);
    });

    async function load(replace) {
        if (replace) clear(results).appendChild(spinner(''));

        try {
            const { items, meta } = await api.list('/journal/entries', {
                limit: PAGE,
                offset: state.offset,
            });

            state.total = meta.total || 0;
            state.items = replace ? items : state.items.concat(items);

            draw();
        } catch (err) {
            clear(results).appendChild(problem(err, () => load(true)));
        }
    }

    function draw() {
        clear(results);

        /*
         * Filtered here, not on the server. The endpoint takes limit,
         * offset, from and to, and nothing else; a search term sent to it
         * is ignored silently, which looks exactly like a search that
         * matched everything. So it filters what has been loaded, and the
         * button below loads more into the same set.
         */
        const needle = state.query.toLowerCase();

        const shown = needle
            ? state.items.filter((e) => `${e.title || ''} ${e.content || ''}`.toLowerCase().includes(needle))
            : state.items;

        if (!shown.length) {
            results.appendChild(state.query
                ? empty(t('journal.nothingMatchedThat'), t('journal.noEntriesContain', { query: state.query }))
                : empty(t('journal.yourJournalIsWaiting'), t('journal.whenYouAreReady')));
            return;
        }

        results.appendChild(h('ul.entries', {}, ...shown.map((e) => h('li', {},
            h('button.entry', {
                type: 'button',
                'aria-label': t('journal.openEntry', { title: e.title || t('journal.entry') }),
                onclick: () => go(`/journal/${encodeURIComponent(e.id)}`),
            },
                h('span.entry__date', { text: formatDate(e.created_at) }),
                h('span.entry__title', {
                    text: e.title || t('journal.defaultTitle', { date: formatDate(e.created_at) }),
                }),
                h('span.entry__peek', { text: String(e.content || '').slice(0, 140) }))))));

        if (state.items.length < state.total) {
            results.appendChild(h('button.btn.btn--quiet.btn--full', {
                type: 'button',
                text: t('web.loadMore'),
                onclick: () => {
                    state.offset += PAGE;
                    void load(false);
                },
            }));
        }
    }

    clear(host).appendChild(page(
        h('header.page__head', {},
            h('h1', { text: t('journal.myJournal') }),
            h('p.lede', { text: t('journal.aPrivateSpaceFor') })),

        h('div.toolbar', {},
            search,
            h('button.btn.btn--amber', {
                type: 'button',
                text: t('journal.newEntry'),
                onclick: () => go('/journal/new'),
            })),

        results));

    await load(true);
}

/* ------------------------------------------------------------------ */

export async function entry(host, { id }) {
    const isNew = id === 'new';

    let existing = null;

    if (!isNew) {
        clear(host).appendChild(spinner(t('journal.openingYourEntry')));

        try {
            existing = await api.get(`/journal/entries/${encodeURIComponent(id)}`);
        } catch (err) {
            clear(host).appendChild(page(problem(err, () => entry(host, { id }))));
            return;
        }
    }

    const title = field('title', t('journal.titleYourReflectionOptional'), {
        value: existing ? existing.title || '' : '',
        maxlength: 150,
    });

    const content = field('content', t('journal.entryContent'), {
        multiline: true,
        rows: 14,
        value: existing ? existing.content || '' : '',
        placeholder: t('journal.startWhereverYouAre'),
        required: true,
    });

    const save = h('button.btn.btn--amber', { type: 'submit', text: t('web.save') });

    let dirty = false;
    const markDirty = () => {
        dirty = true;
    };
    title.input.addEventListener('input', markDirty);
    content.input.addEventListener('input', markDirty);

    const leave = async () => {
        if (dirty) {
            const ok = await confirmDialog({
                title: t('journal.leaveWithoutSaving'),
                body: t('journal.wordsNotKept'),
                confirmLabel: t('journal.discard'),
            });

            if (!ok) return;
        }

        go('/journal');
    };

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();

            if (!content.input.value.trim()) {
                content.setError(t('journal.startWhereverYouAre'));
                content.input.focus();
                return;
            }

            save.disabled = true;

            const body = {
                title: title.input.value.trim(),
                content: content.input.value,
            };

            try {
                if (isNew) await api.post('/journal/entries', body);
                else await api.patch(`/journal/entries/${encodeURIComponent(id)}`, body);

                dirty = false;
                toast(t('web.saved'));
                go('/journal');
            } catch (err) {
                toast(err.message, 'bad');
                save.disabled = false;
            }
        },
    },
        title,
        content,
        h('p.quiet', { text: t('journal.thisEntryIsVisible') }),
        h('div.actions', {},
            save,
            h('button.btn.btn--quiet', { type: 'button', text: t('web.cancel'), onclick: leave }),
            existing
                ? h('button.btn.btn--danger', {
                    type: 'button',
                    text: t('journal.delete'),
                    onclick: async () => {
                        const ok = await confirmDialog({
                            title: t('journal.deleteThisEntry'),
                            body: t('journal.deleteIsPermanent'),
                            confirmLabel: t('journal.delete'),
                        });

                        if (!ok) return;

                        try {
                            await api.del(`/journal/entries/${encodeURIComponent(id)}`);
                            dirty = false;
                            go('/journal');
                        } catch (err) {
                            toast(err.message, 'bad');
                        }
                    },
                })
                : null));

    clear(host).appendChild(page(
        h('button.back', { type: 'button', text: t('web.back'), onclick: leave }),
        h('header.page__head', {},
            h('h1', { text: isNew ? t('journal.newEntry') : t('journal.editing') }),
            h('p.lede', { text: t('journal.takeAllTheTime') })),
        form));
}
