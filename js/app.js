/**
 * Start-up, navigation chrome, and leaving quickly.
 */

import { session } from './store.js';
import { api } from './api.js';
import { icon } from './icons.js';
import * as progress from './progress.js';
import { t, startLocale } from './i18n.js';
import { route, setNotFound, startRouter, setNavigator, go, path, resolve } from './router.js';
import { h, clear, toast } from './ui.js';

import * as auth from './views/auth.js';
import * as learn from './views/learn.js';
import * as journal from './views/journal.js';
import * as mood from './views/mood.js';
import * as account from './views/profile.js';
import { consult } from './views/consult.js';
import * as lockView from './views/lock.js';
import { notFound as notFoundView } from './views/notfound.js';
import * as vault from './lock.js';

const main = document.getElementById('main');
const bar = document.getElementById('bar');
const barNav = document.getElementById('bar-nav');
const tabs = document.getElementById('tabs');

const SECTIONS = [
    { to: '/learn', key: 'tab.learn', icon: 'learn' },
    { to: '/journal', key: 'tab.journal', icon: 'journal' },
    { to: '/track', key: 'tab.track', icon: 'track' },
    { to: '/profile', key: 'tab.profile', icon: 'profile' },
];

/* ------------------------------------------------------------------ */
/* Leaving quickly                                                     */

const NEUTRAL = 'https://www.google.com';

/*
 * Safe Exit.
 *
 * The app's version shows a PIN screen and stays put, because a phone has
 * nowhere else to go. A browser does: leaving the site altogether is the
 * stronger move, since a lock screen still shows the address and the tab
 * title to anybody standing there.
 *
 * What is left behind depends on whether a PIN was set. With one, the
 * vault stays and only the keys are dropped, so coming back asks for the
 * PIN and nothing else. Without one there is nothing safe to come back
 * to, so both stores go and the next visit starts at sign-in.
 *
 * Sound first. A lesson still reading aloud after the screen has changed
 * defeats the whole point of the button.
 *
 * It replaces the page rather than pushing one, so Back does not return
 * here. It cannot clear browser history, and the website says so.
 */
function safeExit() {
    for (const player of document.querySelectorAll('audio, video')) {
        try {
            player.pause();
            player.src = '';
        } catch {
            /* going anyway */
        }
    }

    try {
        if (vault.hasPin()) {
            session.lockNow();
        } else {
            window.sessionStorage.clear();
            window.localStorage.clear();
        }
    } catch {
        /* private mode refuses; leaving still matters more */
    }

    // Not awaited. Leaving must not wait on a cache delete, and the
    // browser finishes the message after the page has gone.
    try {
        navigator.serviceWorker?.controller?.postMessage('tc:forget');
    } catch {
        /* nothing to forget */
    }

    window.location.replace(NEUTRAL);
}

/**
 * Signing out, properly.
 *
 * Tells the server first so the refresh token dies on its side too, then
 * clears everything here whatever the network said. A reader on a
 * borrowed machine must not stay signed in because a request timed out.
 */
async function logout() {
    const refresh = session.get('refresh_token');

    try {
        if (refresh) await api.post('/auth/logout', { refresh_token: refresh });
    } catch {
        /* going anyway */
    }

    session.clear();

    try {
        navigator.serviceWorker?.controller?.postMessage('tc:forget');
    } catch {
        /* nothing cached */
    }

    drawChrome();
    go('/', { replace: true });
}

function wireLeave() {
    document.getElementById('logout')?.addEventListener('click', () => {
        void logout();
    });

    // Safe Exit was double-Escape and nothing else, which is no use at
    // all on the touchscreen most readers are holding. The shortcut
    // stays for anyone who has learnt it.
    document.getElementById('safe-exit')?.addEventListener('click', safeExit);

    let last = 0;

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;

        // An open dialog takes Escape for itself: closing a confirmation
        // should never be half of leaving the site.
        if (document.querySelector('dialog[open]')) {
            last = 0;
            return;
        }

        const now = Date.now();
        if (now - last < 1000) safeExit();
        last = now;
    });
}

/* ------------------------------------------------------------------ */
/* Chrome                                                              */

function here() {
    return path().split('?')[0];
}

function drawChrome() {
    const signedIn = session.signedIn();

    const label = document.querySelector('.leave__label');
    const button = document.getElementById('logout');

    if (label) label.textContent = t('profile.signOut');
    if (button && !button.firstElementChild?.classList.contains('icon')) {
        button.insertBefore(icon('logout'), button.firstChild);
    }

    const exitLabel = document.querySelector('.exit__label');
    const exit = document.getElementById('safe-exit');

    if (exitLabel) exitLabel.textContent = t('common.safeExit');
    if (exit) {
        exit.setAttribute('aria-label', t('common.safeExitLeavesFor'));
        if (!exit.firstElementChild?.classList.contains('icon')) {
            exit.insertBefore(icon('door'), exit.firstChild);
        }
    }

    bar.hidden = !signedIn;
    tabs.hidden = !signedIn;

    if (!signedIn) return;

    const current = here();

    const match = (to) => current === to || current.startsWith(`${to}/`)
        || (to === '/learn' && (current.startsWith('/level/') || current.startsWith('/lesson/') || current.startsWith('/quiz/')));

    clear(barNav);
    clear(tabs);

    for (const s of SECTIONS) {
        const on = match(s.to);

        barNav.appendChild(h('a', {
            href: `#${s.to}`,
            'aria-current': on ? 'page' : null,
        }, icon(s.icon), h('span', { text: t(s.key) })));

        tabs.appendChild(h('a.tab', {
            href: `#${s.to}`,
            'aria-current': on ? 'page' : null,
        }, icon(s.icon), h('span', { text: t(s.key) })));
    }
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */

/** Wraps a screen so it cannot be reached without a session. */
function guard(view) {
    return async (ctx) => {
        // A shut vault comes before everything, including the sign-in
        // check: there is a session, it is simply not open yet.
        if (session.needsUnlock()) {
            bar.hidden = true;
            tabs.hidden = true;
            lockView.locked(main, { onOpen: () => void resolveAgain() });
            return;
        }

        if (!session.signedIn()) {
            go('/', { replace: true });
            return;
        }

        drawChrome();
        await view(main, ctx.params || {});
        drawChrome();
        main.focus({ preventScroll: true });
    };
}

/** The reverse: a signed-in reader has no business on the sign-in screen. */
function open_(view) {
    return async (ctx) => {
        if (session.needsUnlock()) {
            go('/learn', { replace: true });
            return;
        }

        if (session.signedIn()) {
            go('/learn', { replace: true });
            return;
        }

        drawChrome();
        view(main, ctx.params || {});
    };
}

route('/', open_(auth.signIn));
route('/register', open_(auth.register));
route('/verify', open_(auth.verify));
route('/forgot', open_(auth.forgot));
route('/reset', open_(auth.reset));

route('/learn', guard(learn.levels));
route('/level/:id', guard(learn.level));
route('/lesson/:id', guard(learn.lesson));
route('/quiz/:id', guard(learn.quiz));

route('/journal', guard(journal.list));
route('/journal/:id', guard(journal.entry));

route('/track', guard(mood.track));
route('/profile', guard(account.profile));
route('/consult', guard(consult));

setNotFound(({ pathname }) => {
    // A shut vault still comes first: there is a session, and the lock
    // screen is the honest answer before anything else.
    if (session.needsUnlock()) {
        bar.hidden = true;
        tabs.hidden = true;
        lockView.locked(main, { onOpen: () => void resolveAgain() });
        return;
    }

    drawChrome();
    notFoundView(main, { pathname });
    main.focus({ preventScroll: true });
});

/* ------------------------------------------------------------------ */

/*
 * Idle locking.
 *
 * The tab being open is not evidence that the person who opened it is
 * still in the chair. After fifteen quiet minutes the keys are dropped
 * from memory and the vault shuts; the PIN reopens it without a round
 * trip to the server or a password.
 *
 * Only with a PIN set. Without one there is nothing to unlock with, and
 * locking would mean signing somebody out of their own journal for
 * reading slowly.
 */
const IDLE_MS = 15 * 60 * 1000;
let idleTimer = null;

function armIdle() {
    clearTimeout(idleTimer);

    if (!vault.hasPin()) return;

    idleTimer = setTimeout(() => {
        if (!session.signedIn()) return;

        session.lockNow();
        void resolveAgain();
    }, IDLE_MS);
}

for (const event of ['pointerdown', 'keydown', 'focus', 'visibilitychange']) {
    window.addEventListener(event, armIdle, { passive: true });
}

async function resolveAgain() {
    armIdle();
    await resolve();
}

/*
 * A screen change counts as work even when it fetches nothing, because
 * some of them do not and the page still changes under the reader.
 */
async function navigate() {
    progress.start();

    try {
        await resolve();
    } finally {
        progress.done();
    }
}

window.addEventListener('tc:signed-out', () => {
    drawChrome();
    toast(t('web.signedOut'), 'bad');
    go('/', { replace: true });
});

window.addEventListener('tc:locale', drawChrome);

/*
 * The worker is registered after the first paint, not before it. A
 * registration that blocks start-up buys offline support for the second
 * visit at the cost of the first one, which is the wrong trade on a
 * connection that is already slow.
 */
function registerWorker() {
    if (!('serviceWorker' in navigator)) return;

    window.addEventListener('load', () => {
        void navigator.serviceWorker.register('sw.js').catch(() => {
            // No offline support, and nothing else changes. Not worth a
            // message: there is nothing the reader can do about it.
        });
    });
}

export function forgetCached() {
    navigator.serviceWorker?.controller?.postMessage('tc:forget');
}

async function start() {
    wireLeave();
    registerWorker();

    try {
        await startLocale();
    } catch {
        // Without a catalogue every label would be its own key. Better to
        // say nothing loaded than to render a screen of dotted names.
        main.appendChild(h('div.shell.pad', {},
            h('h1', { text: 'TraumaCompendium' }),
            h('p', { text: 'This page could not finish loading. Check your connection and refresh.' })));
        return;
    }

    armIdle();
    drawChrome();
    setNavigator(navigate);
    await startRouter();
}

void start();
