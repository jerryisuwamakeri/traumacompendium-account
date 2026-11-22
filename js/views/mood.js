/**
 * Mood: a check-in, and what the last month looked like.
 *
 * The five points are not a score out of five with a right answer at the
 * top. They are five states, and the screen says so rather than colouring
 * the low end red.
 */

import { api } from '../api.js';
import { t } from '../i18n.js';
import { h, clear, toast, spinner, empty, problem, confirmDialog, formatDate , pageHead, page, moodFace } from '../ui.js';
import { icon } from '../icons.js';

/*
 * The stored value stays English on purpose, and only the label is
 * translated. Two readers picking the same feeling in different languages
 * must land in the same bar, or the frequency chart splits one word into
 * eight.
 */
const TAGS = [
    'Calm', 'Grounded', 'Reflective', 'Hopeful', 'Connected', 'Tired',
    'Tense', 'Anxious', 'Overwhelmed', 'Numb', 'Restless', 'Irritable',
];

const SCALE = [
    { score: 1, key: 'mood.tender', caption: 'mood.tenderCaption' },
    { score: 2, key: 'mood.low', caption: 'mood.lowCaption' },
    { score: 3, key: 'mood.neutral', caption: 'mood.neutralCaption' },
    { score: 4, key: 'mood.steady', caption: 'mood.steadyCaption' },
    { score: 5, key: 'mood.bright', caption: 'mood.brightCaption' },
];

export async function track(host) {
    clear(host).appendChild(spinner(''));

    const state = { score: null, tags: new Set() };

    const scale = h('div.scale', { role: 'radiogroup', 'aria-label': t('track.currentState') },
        ...SCALE.map((s) => {
            const btn = h('button.scale__pick', {
                type: 'button',
                role: 'radio',
                'aria-checked': 'false',
                'aria-label': t('mood.outOfFive', { label: t(s.key), value: s.score }),
                onclick: () => {
                    state.score = s.score;

                    for (const el of scale.children) {
                        const on = Number(el.dataset.score) === s.score;
                        el.setAttribute('aria-checked', on ? 'true' : 'false');
                        el.classList.toggle('is-on', on);
                    }
                },
                dataset: { score: String(s.score) },
            },
                moodFace(s.score),
                h('span.scale__label', { text: t(s.key) }),
                h('span.scale__caption', { text: t(s.caption) }));

            return btn;
        }));

    const tagRow = h('div.tags', {}, ...TAGS.map((tag) => {
        const btn = h('button.tag', {
            type: 'button',
            'aria-pressed': 'false',
            text: tag,
            onclick: () => {
                if (state.tags.has(tag)) state.tags.delete(tag);
                else state.tags.add(tag);

                const on = state.tags.has(tag);
                btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                btn.classList.toggle('is-on', on);
            },
        });

        return btn;
    }));

    const note = h('textarea.note-input', {
        rows: 4,
        maxlength: 2000,
        placeholder: t('track.whatIsYourBody'),
        'aria-label': t('track.optionalNote'),
    });

    const save = h('button.btn.btn--amber', { type: 'submit', text: t('track.logThisCheckIn') });

    const history = h('div', {});

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();

            if (state.score === null) {
                toast(t('track.howAreYouRight'), 'bad');
                return;
            }

            save.disabled = true;

            try {
                await api.post('/mood/entries', {
                    score: state.score,
                    tags: Array.from(state.tags),
                    note: note.value.trim(),
                });

                toast(t('track.loggedThankYouFor'));

                state.score = null;
                state.tags.clear();
                note.value = '';

                for (const el of scale.children) {
                    el.setAttribute('aria-checked', 'false');
                    el.classList.remove('is-on');
                }
                for (const el of tagRow.children) {
                    el.setAttribute('aria-pressed', 'false');
                    el.classList.remove('is-on');
                }

                await loadHistory();
            } catch (err) {
                toast(err.message, 'bad');
            } finally {
                save.disabled = false;
            }
        },
    },
        h('h2', { text: t('track.howAreYouRight') }),
        h('p.quiet', { text: t('track.thereAreNoWrong') }),
        scale,

        h('h2', { text: t('track.whatIsPresent') }),
        tagRow,

        h('h2', { text: t('track.aNoteIfYou') }),
        note,

        h('div.actions', {}, save));

    async function loadHistory() {
        clear(history).appendChild(spinner(''));

        try {
            const [{ items }, summary] = await Promise.all([
                api.list('/mood/entries', { limit: 30 }),
                api.get('/mood/summary'),
            ]);

            clear(history);

            if (!items.length) {
                history.appendChild(empty(t('track.nothingLoggedYet'), t('track.afterAFewNotes')));
                return;
            }

            history.appendChild(weekStrip(items));

            history.appendChild(h('div.stats', {},
                h('div.stat', {},
                    h('span.stat__n', {
                        text: summary.average_score === null
                            ? '--'
                            : Number(summary.average_score).toFixed(1),
                    }),
                    h('span.stat__label', { text: `${t('track.average')} ${t('track.outOf5')}` })),
                h('div.stat', {},
                    h('span.stat__n', { text: String(summary.entry_count || 0) }),
                    h('span.stat__label', { text: t('track.thisMonth') }))));

            if ((summary.tag_frequency || []).length) {
                const top = summary.tag_frequency.slice(0, 8);
                const most = Math.max(...top.map((f) => f.count), 1);

                history.appendChild(h('section', {},
                    h('h2', { text: t('track.wordsYouReachedFor') }),
                    h('ul.bars', {}, ...top.map((f) => h('li', {},
                        h('span.bars__label', { text: f.tag }),
                        h('span.bars__track', {}, h('span', {
                            style: { width: `${Math.round((f.count / most) * 100)}%` },
                        })),
                        h('span.bars__n', { text: String(f.count) }))))));
            }

            history.appendChild(h('section', {},
                h('h2', { text: t('track.recentNotes') }),
                h('ul.checkins', {}, ...items.map((e) => {
                    const point = SCALE.find((s) => s.score === e.score);

                    return h('li', {},
                        h('div', {},
                            h('span.checkins__when', { text: formatDate(e.created_at, true) }),
                            h('span.checkins__score', {
                                text: point ? `${t(point.key)} (${e.score}/5)` : `${e.score}/5`,
                            }),
                            (e.tags || []).length
                                ? h('span.checkins__tags', { text: e.tags.join(' · ') })
                                : null,
                            e.note ? h('p.checkins__note', { text: e.note }) : null),

                        h('button.icon-btn', {
                            type: 'button',
                            'aria-label': t('track.deleteMoodNote', { when: formatDate(e.created_at) }),
                            text: '×',
                            onclick: async () => {
                                const ok = await confirmDialog({
                                    title: t('track.deleteMoodNote', { when: formatDate(e.created_at) }),
                                    body: t('journal.deleteIsPermanent'),
                                    confirmLabel: t('journal.delete'),
                                });

                                if (!ok) return;

                                try {
                                    await api.del(`/mood/entries/${encodeURIComponent(e.id)}`);
                                    await loadHistory();
                                } catch (err) {
                                    toast(err.message, 'bad');
                                }
                            },
                        }));
                }))));
        } catch (err) {
            clear(history).appendChild(problem(err, loadHistory));
        }
    }

    clear(host).appendChild(page(
        pageHead(t('track.gentleCheckIn'), t('track.thereAreNoNegative')),
        form,
        h('hr.rule', {}),
        h('h2', { text: t('track.yourLast30Days') }),
        history));

    await loadHistory();
}

/* ------------------------------------------------------------------ */

/**
 * The last seven days, one bar each.
 *
 * The app shows this and it is the most useful thing on the screen: a
 * month of averages tells you less than seeing that Tuesday and Wednesday
 * were both thin. A day with no check-in is an outline, not a zero, so a
 * quiet week does not read as a bad one.
 */
function weekStrip(entries) {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let back = 6; back >= 0; back -= 1) {
        const day = new Date(today);
        day.setDate(today.getDate() - back);
        days.push({ day, scores: [] });
    }

    for (const entry of entries) {
        const when = new Date(entry.created_at);
        when.setHours(0, 0, 0, 0);

        const slot = days.find((d) => d.day.getTime() === when.getTime());
        if (slot) slot.scores.push(entry.score);
    }

    const label = (d) => {
        try {
            return d.toLocaleDateString(document.documentElement.lang || 'en', { weekday: 'narrow' });
        } catch {
            return '';
        }
    };

    return h('section', {},
        h('h2', { text: t('track.thisWeek') }),
        h('div.week', {}, ...days.map(({ day, scores }) => {
            const average = scores.length
                ? scores.reduce((a, b) => a + b, 0) / scores.length
                : null;

            const name = average === null
                ? t('track.dayNoEntry', { day: label(day) })
                : t('track.dayAnnounce', {
                    day: label(day),
                    label: t(SCALE[Math.round(average) - 1]?.key || 'mood.neutral'),
                    value: average.toFixed(1),
                });

            return h(`div.week__day${average === null ? '.week__day--none' : ''}`, {
                role: 'img',
                'aria-label': name,
            },
                h('div.week__bar', {},
                    average === null
                        ? null
                        : h('span.week__fill', { style: { height: `${(average / 5) * 100}%` } })),
                h('span.week__label', { text: label(day) }));
        })));
}
