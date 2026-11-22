/**
 * The curriculum: levels, lessons, the reader, and the questions.
 */

import { api } from '../api.js';
import { t, locale } from '../i18n.js';
import { go } from '../router.js';
import { renderRich } from '../richtext.js';
import { prefs } from '../store.js';
import { h, clear, toast, spinner, empty, problem, confirmDialog } from '../ui.js';

const loc = () => ({ locale: locale() });

function page(title, ...body) {
    return h('div.page', {}, h('div.shell', {}, ...body));
}

function head(title, lede) {
    return h('header.page__head', {},
        h('h1', { text: title }),
        lede ? h('p.lede', { text: lede }) : null);
}

/* ------------------------------------------------------------------ */
/* Levels                                                              */

export async function levels(host) {
    clear(host).appendChild(spinner(t('lesson.openingYourLesson')));

    try {
        const rows = await api.get('/learning/progress', { query: loc() });

        if (!rows.length) {
            clear(host).appendChild(page('', head(t('learn.noLessons.title')),
                empty(t('learn.noLessons.title'), t('learn.noLessons.body'))));
            return;
        }

        const total = rows.reduce((n, r) => n + r.total_lessons, 0);
        const done = rows.reduce((n, r) => n + r.completed_lessons, 0);

        clear(host).appendChild(page('',
            head(t('learn.welcomeBack'), t('learn.gentleSteps')),

            h('div.meter', {},
                h('div.meter__bar', {}, h('span', {
                    style: { width: `${total ? Math.round((done / total) * 100) : 0}%` },
                })),
                h('p.meter__label', {
                    text: t('learn.lessonsCompleted', { done, total }),
                })),

            h('ul.levels', {}, ...rows.map((row, i) => {
                const level = row.level;
                const complete = row.total_lessons > 0 && row.completed_lessons === row.total_lessons;

                return h('li', {},
                    h('button.level', {
                        type: 'button',
                        onclick: () => go(`/level/${encodeURIComponent(level.id)}`),
                    },
                        h('span.level__n', { text: String(level.number).padStart(2, '0') }),
                        h('span.level__body', {},
                            h('span.level__name', { text: level.name }),
                            level.description
                                ? h('span.level__note', { text: level.description })
                                : null,
                            h('span.level__state', {
                                text: row.completed_lessons === 0
                                    ? t('learn.notStarted')
                                    : complete
                                        ? t('lesson.completed')
                                        : t('learn.completedCount', { count: row.completed_lessons }),
                            })),
                        row.badge_earned ? h('span.level__badge', { text: t('learn.badgeEarned') }) : null));
            })),

            h('div.note', {},
                h('h3', { text: t('learn.noPace.title') }),
                h('p', { text: t('learn.noPace.body') }))));
    } catch (err) {
        clear(host).appendChild(page('', problem(err, () => levels(host))));
    }
}

/* ------------------------------------------------------------------ */
/* One level                                                           */

export async function level(host, { id }) {
    clear(host).appendChild(spinner(t('lesson.openingYourLesson')));

    try {
        const [lessons, rows] = await Promise.all([
            api.get(`/learning/levels/${encodeURIComponent(id)}/lessons`, { query: loc() }),
            api.get('/learning/progress', { query: loc() }),
        ]);

        const row = rows.find((r) => r.level.id === id);
        const name = row ? row.level.name : '';

        clear(host).appendChild(page('',
            h('button.back', { type: 'button', onclick: () => go('/learn'), text: t('web.back') }),
            head(name, row ? t('learn.lessonsCompleted', {
                done: row.completed_lessons,
                total: row.total_lessons,
            }) : ''),

            lessons.length === 0
                ? empty(t('learn.noLessons.title'), t('learn.noLessons.body'))
                : h('ol.lessons', {}, ...lessons.map((lesson, i) => h('li', {},
                    h('button.lesson-row', {
                        type: 'button',
                        onclick: () => go(`/lesson/${encodeURIComponent(lesson.id)}`),
                    },
                        h('span.lesson-row__n', { text: String(i + 1) }),
                        h('span.lesson-row__body', {},
                            h('span.lesson-row__title', { text: lesson.title }),
                            lesson.subtitle
                                ? h('span.lesson-row__sub', { text: lesson.subtitle })
                                : null),
                        lesson.fell_back
                            ? h('span.chip', { text: 'EN', title: t('language.partial', { percent: '' }) })
                            : null))))));
    } catch (err) {
        clear(host).appendChild(page('', problem(err, () => level(host, { id }))));
    }
}

/* ------------------------------------------------------------------ */
/* The reader                                                          */

const SIZES = [0.9, 1, 1.15, 1.3];

export async function lesson(host, { id }) {
    clear(host).appendChild(spinner(t('lesson.openingYourLesson')));

    try {
        const data = await api.get(`/learning/lessons/${encodeURIComponent(id)}`, { query: loc() });

        let scale = Number(prefs.get('textScale', '1')) || 1;

        const body = h('div.reader__body', {});
        renderRich(body, data.content || '');

        const apply = () => {
            body.style.fontSize = `${scale}rem`;
            prefs.set('textScale', scale);
        };

        const sizeButton = h('button.btn.btn--quiet.btn--small', {
            type: 'button',
            'aria-label': t('lesson.changeTextSize'),
            text: 'A',
            onclick: () => {
                const i = SIZES.indexOf(scale);
                scale = SIZES[(i + 1) % SIZES.length] ?? 1;
                apply();
            },
        });

        const complete = h('button.btn.btn--amber', {
            type: 'button',
            text: t('lesson.markUnderstood'),
            onclick: async () => {
                complete.disabled = true;

                try {
                    const result = await api.post(`/learning/lessons/${encodeURIComponent(id)}/complete`, {});
                    toast(t('lesson.lessonComplete'));

                    if (result && result.certificate_issued) {
                        toast(t('lesson.lastInLevel'));
                    }

                    go(`/level/${encodeURIComponent(data.level_id)}`);
                } catch (err) {
                    toast(err.message, 'bad');
                    complete.disabled = false;
                }
            },
        });

        /*
         * Narration.
         *
         * The file sits on public object storage, so an audio element can
         * play it directly; it is the one thing in the app that needs no
         * token. Asked for after the lesson has drawn, because the words
         * are the lesson and the voice is an offer.
         */
        const listen = h('div.listen', { hidden: true });

        void api.get(`/learning/lessons/${encodeURIComponent(id)}/audio`, { query: loc() })
            .then((audio) => {
                if (!audio || !audio.available || !audio.url) return;

                const player = h('audio', { controls: true, preload: 'none', src: audio.url });

                player.addEventListener('error', () => {
                    clear(listen).appendChild(h('p.quiet', { text: t('narration.couldNotLoad') }));
                });

                clear(listen).appendChild(h('p.listen__label', {},
                    h('strong', { text: t('narration.listen') }),
                    audio.fell_back ? h('span', { text: ` ${t('narration.inEnglish')}` }) : null));

                listen.appendChild(player);
                listen.hidden = false;
            })
            .catch(() => {
                // No narration is the common case, not a fault worth saying.
            });

        const scripture = (data.scriptures || []).length
            ? h('section.scripture', {},
                h('h2', { text: t('scripture.scripture') }),
                ...data.scriptures.map((s) => h('blockquote', {},
                    h('p', { text: s.text || s.body || '' }),
                    h('cite', { text: s.reference || s.ref || '' }))))
            : null;

        clear(host).appendChild(page('',
            h('div.reader__bar', {},
                h('button.back', {
                    type: 'button',
                    onclick: () => go(`/level/${encodeURIComponent(data.level_id)}`),
                    text: t('web.back'),
                }),
                sizeButton),

            h('article.reader', {},
                h('header', {},
                    h('p.kicker', { text: t('lesson.lessonNumber', { number: data.module_number || '' }) }),
                    h('h1', { text: data.title }),
                    data.subtitle ? h('p.lede', { text: data.subtitle }) : null),

                data.fell_back
                    ? h('p.notice', { text: t('language.partial', { percent: '' }) })
                    : null,

                listen,

                body,

                data.key_message
                    ? h('div.note', {}, h('h3', { text: t('lesson.title') }), h('p', { text: data.key_message }))
                    : null,

                scripture,

                h('p.quiet', { text: t('lesson.thereIsNoTimer') }),

                h('div.actions', {},
                    complete,
                    h('button.btn.btn--quiet', {
                        type: 'button',
                        text: t('lesson.takeTheQuiz'),
                        onclick: () => go(`/quiz/${encodeURIComponent(id)}`),
                    })))));

        apply();
        window.scrollTo(0, 0);
    } catch (err) {
        clear(host).appendChild(page('', problem(err, () => lesson(host, { id }))));
    }
}

/* ------------------------------------------------------------------ */
/* The questions                                                       */

export async function quiz(host, { id }) {
    clear(host).appendChild(spinner(t('quiz.preparingYourQuestions')));

    try {
        const data = await api.get(`/learning/lessons/${encodeURIComponent(id)}/quiz`, { query: loc() });
        const questions = data.questions || [];

        if (!questions.length) {
            clear(host).appendChild(page('', empty(t('quiz.title'), t('quiz.noneForLesson')),
                h('button.btn.btn--quiet', {
                    type: 'button',
                    text: t('quiz.backToTheLesson'),
                    onclick: () => go(`/lesson/${encodeURIComponent(id)}`),
                })));
            return;
        }

        const answers = {};

        const submit = h('button.btn.btn--amber', {
            type: 'submit',
            text: t('quiz.submitAnswers'),
        });

        const form = h('form.quiz', {
            novalidate: true,
            onsubmit: async (e) => {
                e.preventDefault();

                const unanswered = questions.length - Object.keys(answers).length;

                if (unanswered > 0) {
                    const ok = await confirmDialog({
                        title: t('quiz.submitWithoutAnswering'),
                        body: t('quiz.takeYourTime'),
                        confirmLabel: t('quiz.submitAnswers'),
                        tone: 'amber',
                    });

                    if (!ok) return;
                }

                submit.disabled = true;

                try {
                    const result = await api.post(
                        `/learning/quizzes/${encodeURIComponent(data.id)}/submit`,
                        { answers },
                    );

                    showResult(host, id, result);
                } catch (err) {
                    toast(err.message, 'bad');
                    submit.disabled = false;
                }
            },
        },
            ...questions.map((q, i) => h('fieldset.question', {},
                h('legend', {}, h('span.kicker', {
                    text: t('quiz.questionOf', { position: i + 1, total: questions.length }),
                }), h('span', { text: q.text })),
                ...q.options.map((o) => h('label.option', {},
                    h('input', {
                        type: 'radio',
                        name: `q-${q.id}`,
                        value: o.id,
                        onchange: () => {
                            answers[q.id] = o.id;
                        },
                    }),
                    h('span', { text: o.text }))))),

            h('p.quiet', { text: t('quiz.scoreIsPrivate') }),
            h('div.actions', {}, submit));

        clear(host).appendChild(page('',
            h('button.back', {
                type: 'button',
                text: t('quiz.backToTheLesson'),
                onclick: () => go(`/lesson/${encodeURIComponent(id)}`),
            }),
            head(t('quiz.lessonQuestions'), t('quiz.takeYourTime')),
            form));

        window.scrollTo(0, 0);
    } catch (err) {
        clear(host).appendChild(page('', problem(err, () => quiz(host, { id }))));
    }
}

function showResult(host, lessonId, result) {
    const good = result.score_percent >= 60;

    clear(host).appendChild(page('',
        head(t('quiz.questionsComplete'), t('quiz.answersMatched', {
            correct: result.correct_answers,
            total: result.total_questions,
        })),

        h('div.score', {}, h('strong', { text: `${Math.round(result.score_percent)}%` })),

        h('p', { text: good ? t('quiz.settledIn') : t('quiz.moreThanOnePass') }),
        h('p.quiet', { text: t('quiz.scoreIsPrivate') }),

        h('div.actions', {},
            h('button.btn.btn--amber', {
                type: 'button',
                text: t('quiz.backToTheLesson'),
                onclick: () => go(`/lesson/${encodeURIComponent(lessonId)}`),
            }),
            h('button.btn.btn--quiet', {
                type: 'button',
                text: t('quiz.tryAgain'),
                onclick: () => go(`/quiz/${encodeURIComponent(lessonId)}`),
            }))));

    window.scrollTo(0, 0);
}
