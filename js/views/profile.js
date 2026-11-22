/**
 * The account: who you are, what you have reached, and how to leave.
 *
 * Export and deletion live here rather than behind a support address,
 * because a right you have to ask somebody for is not quite a right.
 */

import { api, ApiError, BASE } from '../api.js';
import { session, prefs } from '../store.js';
import { t, LANGUAGES, setLocale, locale } from '../i18n.js';
import { go } from '../router.js';
import { h, clear, toast, spinner, problem, field, confirmDialog, applyFieldErrors , pageHead, page } from '../ui.js';
import { pinCard } from './lock.js';
import { icon } from '../icons.js';

function card(title, ...body) {
    return h('section.card', {}, title ? h('h2', { text: title }) : null, ...body);
}

export async function profile(host) {
    clear(host).appendChild(spinner(''));

    try {
        const [user, rows] = await Promise.all([
            api.get('/users/me'),
            api.get('/learning/progress', { query: { locale: locale() } }),
        ]);

        session.setUser(user);

        const totalLessons = rows.reduce((n, r) => n + r.total_lessons, 0);
        const doneLessons = rows.reduce((n, r) => n + r.completed_lessons, 0);
        const badges = rows.filter((r) => r.badge_earned).length;

        clear(host).appendChild(page(
            pageHead(user.full_name, user.email),

            h('div.profile-grid', {},
                avatarCard(user),

            h('div.stats', {},
                h('div.stat', {},
                    h('span.stat__n', { text: `${doneLessons}/${totalLessons}` }),
                    h('span.stat__label', { text: `${t('profile.lessons')} ${t('profile.completed')}` })),
                h('div.stat', {},
                    h('span.stat__n', { text: String(badges) }),
                    h('span.stat__label', { text: t('profile.badges') }))),

            nameCard(user),
            pinCard(),
            languageCard(),
            badgesCard(rows),
            certificatesCard(rows),
            dataCard(),

            card(null,
                h('button.btn.btn--quiet.btn--full', {
                    type: 'button',
                    text: t('profile.signOut'),
                    onclick: async () => {
                        const ok = await confirmDialog({
                            title: t('profile.signOutOfThis'),
                            body: t('profile.yourLessonsJournalAnd'),
                            confirmLabel: t('profile.signOut'),
                            tone: 'amber',
                        });

                        if (!ok) return;

                        const refresh = session.get('refresh_token');

                        // Told to the server so the refresh token dies on
                        // its side too, but the local clear happens either
                        // way: a signing-out reader on a borrowed machine
                        // must not stay signed in because the network blinked.
                        try {
                            if (refresh) await api.post('/auth/logout', { refresh_token: refresh });
                        } catch {
                            /* leaving anyway */
                        }

                        session.clear();

                        try {
                            navigator.serviceWorker?.controller?.postMessage('tc:forget');
                        } catch {
                            /* nothing cached */
                        }

                        go('/', { replace: true });
                    },
                })),

            ),

            h('p.quiet.centred', { text: t('profile.traumacompendiumTraumaInformedAnd') })));
    } catch (err) {
        clear(host).appendChild(page(problem(err, () => profile(host))));
    }
}

/* ------------------------------------------------------------------ */

function avatarCard(user) {
    const img = h('div.avatar', {}, h('span.avatar__initial', {
        text: (user.full_name || '?').trim().charAt(0).toUpperCase(),
    }));

    if (user.has_avatar) {
        void api.avatarUrl().then((url) => {
            if (!url) return;
            clear(img).appendChild(h('img', { src: url, alt: '' }));
        });
    }

    const input = h('input', {
        type: 'file',
        accept: 'image/jpeg,image/png,image/webp',
        hidden: true,
        onchange: async () => {
            const file = input.files && input.files[0];
            if (!file) return;

            if (file.size > 6 * 1024 * 1024) {
                toast(t('web.pictureTooBig'), 'bad');
                input.value = '';
                return;
            }

            const form = new FormData();
            form.append('avatar', file);

            try {
                await api.post('/users/me/avatar', form);
                toast(t('web.saved'));

                const url = await api.avatarUrl();
                if (url) clear(img).appendChild(h('img', { src: url, alt: '' }));
            } catch (err) {
                toast(err.message, 'bad');
            } finally {
                input.value = '';
            }
        },
    });

    return card(null, h('div.avatar-row', {},
        img,
        h('div', {},
            h('button.btn.btn--quiet.btn--small', {
                type: 'button',
                text: t('profile.edit'),
                onclick: () => input.click(),
            }),
            user.has_avatar
                ? h('button.btn.btn--quiet.btn--small', {
                    type: 'button',
                    text: t('journal.delete'),
                    onclick: async () => {
                        try {
                            await api.del('/users/me/avatar');
                            clear(img).appendChild(h('span.avatar__initial', {
                                text: (user.full_name || '?').charAt(0).toUpperCase(),
                            }));
                        } catch (err) {
                            toast(err.message, 'bad');
                        }
                    },
                })
                : null,
            input)));
}

function nameCard(user) {
    const name = field('full_name', t('profile.preferredName'), {
        value: user.full_name || '',
        required: true,
    });

    const save = h('button.btn.btn--amber', { type: 'submit', text: t('profile.saveChanges') });

    return card(t('profile.identity'), h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            save.disabled = true;

            try {
                const updated = await api.patch('/users/me', {
                    full_name: name.input.value.trim(),
                });

                session.setUser(updated);
                toast(t('profile.savedThisIsHow'));
            } catch (err) {
                if (err instanceof ApiError && !applyFieldErrors([name], err)) toast(err.message, 'bad');
            } finally {
                save.disabled = false;
            }
        },
    }, name, h('div.actions', {}, save)),

        h('dl.detail', {},
            h('dt', { text: t('profile.emailAddress') }), h('dd', { text: user.email }),
            h('dt', { text: t('profile.phoneNumber') }), h('dd', { text: user.phone || '' })),

        h('p.quiet', { text: t('profile.changingYourEmailOr') }));
}

function languageCard() {
    const select = h('select', {
        'aria-label': t('language.title'),
        onchange: async () => {
            await setLocale(select.value);
            toast(t('language.reloadNotice.body'));
            window.location.reload();
        },
    }, ...LANGUAGES.map((l) => h('option', {
        value: l.code,
        selected: l.code === locale(),
        text: l.native,
    })));

    return card(t('language.title'), select,
        h('p.quiet', { text: t('language.choiceStaysOnDevice') }));
}

function certificatesCard(rows) {
    const finished = rows.filter((r) => r.total_lessons > 0 && r.completed_lessons === r.total_lessons);

    if (!finished.length) {
        return card(t('profile.certificates'),
            h('p.quiet', { text: t('profile.forTheLevelsYou') }));
    }

    const list = h('ul.plain', {});

    for (const row of finished) {
        const line = h('li', {}, h('span', { text: row.level.name }));
        list.appendChild(line);

        void api.get(`/learning/levels/${encodeURIComponent(row.level.id)}/certificate`)
            .then((cert) => {
                line.appendChild(h('code.serial', { text: cert.serial }));
            })
            .catch(() => {
                /* a level finished before certificates existed has none */
            });
    }

    return card(t('profile.certificates'), list,
        h('p.quiet', { text: t('web.serialCheck') }));
}

function dataCard() {
    const box = card(t('journal.yourCopy'),
        h('p', { text: t('journal.everyEntryInOne') }),

        h('div.actions', {},
            h('button.btn.btn--quiet', {
                type: 'button',
                text: `${t('journal.exportMyJournal')} (JSON)`,
                onclick: () => download('json'),
            }),
            h('button.btn.btn--quiet', {
                type: 'button',
                text: `${t('journal.exportMyJournal')} (CSV)`,
                onclick: () => download('csv'),
            })),

        h('hr.rule', {}),

        h('h3', { text: t('deleteAccount.title') }),
        h('p', { text: t('deleteAccount.noHolding') }),

        h('button.btn.btn--danger', {
            type: 'button',
            text: t('deleteAccount.deleteNow'),
            onclick: deleteAccount,
        }));

    box.classList.add('profile-wide');
    return box;
}

/**
 * The export, fetched rather than linked.
 *
 * A plain link cannot carry the Authorization header, and the route is
 * authenticated, so the file is fetched and handed to the browser as a
 * blob. The object URL is revoked straight after: it is somebody's whole
 * journal and it should not sit in memory longer than the click.
 */
async function download(format) {
    try {
        const res = await fetch(`${BASE}/journal/export?format=${format}`, {
            headers: { Authorization: `Bearer ${session.get('access_token') || ''}` },
        });

        if (!res.ok) throw new Error('export');

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        const a = h('a', {
            href: url,
            download: `traumacompendium-journal.${format}`,
        });

        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
        toast(t('journal.exportFailed'), 'bad');
    }
}

async function deleteAccount() {
    const password = field('password', t('auth.password'), {
        type: 'password',
        autocomplete: 'current-password',
        required: true,
    });

    const ok = await confirmDialog({
        title: t('deleteAccount.title'),
        body: t('deleteAccount.eyebrow'),
        confirmLabel: t('deleteAccount.deleteNow'),
    });

    if (!ok) return;

    // Asked for after the warning, so the password is typed by somebody who
    // has already read what it does.
    const dialog = h('dialog.sheet', {});

    const confirmBtn = h('button.btn.btn--danger', {
        type: 'submit',
        text: t('deleteAccount.deleteNow'),
    });

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            confirmBtn.disabled = true;

            try {
                await api.del('/users/me', { password: password.input.value });

                session.clear();
                dialog.close();
                dialog.remove();

                toast(t('web.accountDeleted'));
                go('/', { replace: true });
            } catch (err) {
                password.setError(err.message);
                confirmBtn.disabled = false;
            }
        },
    },
        password,
        h('div.sheet__actions', {},
            h('button.btn.btn--quiet', {
                type: 'button',
                text: t('web.cancel'),
                onclick: () => {
                    dialog.close();
                    dialog.remove();
                },
            }),
            confirmBtn));

    dialog.appendChild(h('div.sheet__in', {},
        h('h2', { text: t('deleteAccount.confirmWithPassword') }),
        form));

    document.body.appendChild(dialog);
    dialog.showModal();
    password.input.focus();
}

function badgesCard(rows) {
    const earned = rows.filter((r) => r.badge_earned);

    if (!earned.length) {
        return card(t('profile.badges'),
            h('p.quiet', { text: t('badges.badgesArriveAsYou') }));
    }

    return card(t('profile.badges'),
        h('ul.badges', {}, ...rows.map((row) => h(`li${row.badge_earned ? '' : '.is-locked'}`, {},
            icon(row.badge_earned
                ? 'badge'
                : row.total_lessons > 0 && row.completed_lessons === row.total_lessons
                    ? 'check'
                    : 'shield'),
            h('span', { text: row.level.name })))),
        h('p.quiet', { text: t('profile.whatYouHaveReached') }));
}
