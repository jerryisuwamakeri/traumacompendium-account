/**
 * The curriculum: levels, lessons, the reader, and the questions.
 */

import { api } from '../api.js';
import { t, locale } from '../i18n.js';
import { go } from '../router.js';
import { renderRich } from '../richtext.js';
import { icon } from '../icons.js';
import { prefs, session } from '../store.js';
import { h, clear, toast, spinner, empty, problem, confirmDialog, pageHead, progressRing, page } from '../ui.js';

const loc = () => ({ locale: locale() });

const head = pageHead;

/* ------------------------------------------------------------------ */
/* Levels                                                              */

export async function levels(host) {
    clear(host).appendChild(spinner(t('lesson.openingYourLesson')));

    try {
        const rows = await api.get('/learning/progress', { query: loc() });

        if (!rows.length) {
            clear(host).appendChild(page( head(t('learn.noLessons.title')),
                empty(t('learn.noLessons.title'), t('learn.noLessons.body'))));
            return;
        }

        const total = rows.reduce((n, r) => n + r.total_lessons, 0);
        const done = rows.reduce((n, r) => n + r.completed_lessons, 0);
        const badges = rows.filter((r) => r.badge_earned).length;

        // The one to carry on with: the first level started but not
        // finished, or failing that the first not started. Not the first
        // incomplete lesson, which the API does not say.
        const resume = rows.find((r) => r.completed_lessons > 0 && r.completed_lessons < r.total_lessons)
            || rows.find((r) => r.completed_lessons === 0 && r.total_lessons > 0);

        const hour = new Date().getHours();
        const greeting = hour < 12 ? 'greeting.morning' : hour < 17 ? 'greeting.afternoon' : 'greeting.evening';

        const name = (session.user()?.full_name || '').trim().split(/\s+/)[0] || '';

        clear(host).appendChild(page(
            head(name ? `${t(greeting)}, ${name}` : t(greeting), t('learn.gentleSteps')),

            resume ? focusCard(resume) : null,

            h('div.tiles', {},
                // The same mark the finished levels carry, because the
                // tile is counting the same thing. A four point sparkle
                // said nothing about completion.
                tile('check', String(done), t('profile.completed')),
                tile('badge', String(badges), t('profile.badges')),
                tile('clock', `${Math.max(0, total - done)}`, t('learn.upNext'))),

            progressRing(
                total ? (done / total) * 100 : 0,
                t('learn.lessonsCompleted', { done, total }),
                t('learn.noPace.title'),
            ),

            h('ul.levels', {}, ...rows.map((row, i) => {
                const level = row.level;
                const complete = row.total_lessons > 0 && row.completed_lessons === row.total_lessons;

                const pct = row.total_lessons
                    ? Math.round((row.completed_lessons / row.total_lessons) * 100)
                    : 0;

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
                            h('span.level__track', {},
                                h('span.level__fill', { style: { width: `${pct}%` } })),
                            h('span.level__state', {
                                text: row.completed_lessons === 0
                                    ? t('learn.notStarted')
                                    : complete
                                        ? t('lesson.completed')
                                        : t('learn.lessonsCompleted', {
                                            done: row.completed_lessons,
                                            total: row.total_lessons,
                                        }),
                            })),
                        /*
                         * Three states, three shapes. A finished level with
                         * no badge showed the same arrow as one not started,
                         * which is the one thing the row most needs to say.
                         */
                        row.badge_earned
                            ? h('span.level__badge', { title: t('learn.badgeEarned') }, icon('badge'))
                            : complete
                                ? h('span.level__done', { title: t('lesson.completed') }, icon('check'))
                                : h('span.level__go', {}, icon('arrow'))));
            })),

            h('div.note', {},
                h('h3', { text: t('learn.noPace.title') }),
                h('p', { text: t('learn.noPace.body') }))));
    } catch (err) {
        clear(host).appendChild(page( problem(err, () => levels(host))));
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

        clear(host).appendChild(page(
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
        clear(host).appendChild(page( problem(err, () => level(host, { id }))));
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
                ...data.scriptures.map(scriptureBlock))
            : null;

        clear(host).appendChild(page(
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
        clear(host).appendChild(page( problem(err, () => lesson(host, { id }))));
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
            clear(host).appendChild(page( empty(t('quiz.title'), t('quiz.noneForLesson')),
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

        clear(host).appendChild(page(
            h('button.back', {
                type: 'button',
                text: t('quiz.backToTheLesson'),
                onclick: () => go(`/lesson/${encodeURIComponent(id)}`),
            }),
            head(t('quiz.lessonQuestions'), t('quiz.takeYourTime')),
            form));

        window.scrollTo(0, 0);
    } catch (err) {
        clear(host).appendChild(page( problem(err, () => quiz(host, { id }))));
    }
}

function showResult(host, lessonId, result) {
    const good = result.score_percent >= 60;

    clear(host).appendChild(page(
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

/* ------------------------------------------------------------------ */

/**
 * The one card that is allowed to be loud.
 *
 * Amber, gradient, its own shadow, at the top of the screen: somebody
 * opening this app usually wants the next thing rather than a menu.
 */
function focusCard(row) {
    const pct = row.total_lessons
        ? Math.round((row.completed_lessons / row.total_lessons) * 100)
        : 0;

    return h('button.focus', {
        type: 'button',
        onclick: () => go(`/level/${encodeURIComponent(row.level.id)}`),
    },
        h('span.focus__rings', {}),
        h('span.focus__body', {},
            h('span.focus__kicker', { text: row.completed_lessons ? t('learn.continue') : t('learn.startFirst') }),
            h('span.focus__title', { text: row.level.name }),
            h('span.focus__meta', {
                text: t('learn.lessonsCompleted', {
                    done: row.completed_lessons,
                    total: row.total_lessons,
                }),
            }),
            h('span.focus__track', {}, h('span.focus__fill', { style: { width: `${pct}%` } }))),
        h('span.focus__go', {}, icon('arrow')));
}

function tile(name, value, label) {
    return h('div.tile', {},
        h('span.tile__icon', {}, icon(name)),
        h('span.tile__n', { text: value }),
        h('span.tile__label', { text: label }));
}

/**
 * One passage, with everything that belongs to it.
 *
 * The verse text is `passage`. I had been reading `text`, which does not
 * exist, so every reading rendered an empty paragraph under a reference:
 * book, chapter and verse, and nothing to read.
 *
 * `translation` is printed, not optional. It says which translation the
 * words are and on what terms they are quoted, and most open Bible
 * licences require that wherever the text appears.
 */
export function scriptureBlock(s) {
    const reflection = Array.isArray(s.reflection) ? s.reflection.filter(Boolean) : [];

    return h('article.verse', {},
        h('blockquote', {},
            h('p.verse__passage', { text: s.passage || '' }),
            h('footer', {},
                h('cite.verse__ref', { text: s.reference || '' }),
                s.translation ? h('span.verse__translation', { text: s.translation }) : null,
                s.is_fallback ? h('span.chip', { text: 'EN' }) : null)),

        s.commentary ? h('p.verse__commentary', { text: s.commentary }) : null,

        reflection.length
            ? h('div.verse__part', {},
                h('h3', { text: t('scripture.reflection') }),
                h('ul', {}, ...reflection.map((q) => h('li', { text: q }))))
            : null,

        s.prayer
            ? h('div.verse__part.verse__part--prayer', {},
                h('h3', { text: t('scripture.prayer') }),
                h('p', { text: s.prayer }),
                h('p.quiet', { text: t('common.yoursToUseAdapt') }))
            : null,

        /*
         * Shown where a passage has a history of being used against
         * survivors. It is the whole reason this block is not just a
         * quotation, so it is not something to leave out of the web
         * version for want of room.
         */
        s.handle_with_care
            ? h('div.verse__care', {},
                h('h3', { text: t('common.handleWithCare') }),
                h('p', { text: s.handle_with_care }))
            : null);
}
