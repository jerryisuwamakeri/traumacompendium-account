/**
 * Start-up, navigation chrome, and leaving quickly.
 */

import { session } from './store.js';
import { t, startLocale } from './i18n.js';
import { route, setNotFound, startRouter, go, path } from './router.js';
import { h, clear, toast } from './ui.js';

import * as auth from './views/auth.js';
import * as learn from './views/learn.js';
import * as journal from './views/journal.js';
import * as mood from './views/mood.js';
import * as account from './views/profile.js';

const main = document.getElementById('main');
const bar = document.getElementById('bar');
const barNav = document.getElementById('bar-nav');
const tabs = document.getElementById('tabs');

const SECTIONS = [
    { to: '/learn', key: 'tab.learn' },
    { to: '/journal', key: 'tab.journal' },
    { to: '/track', key: 'tab.track' },
    { to: '/profile', key: 'tab.profile' },
];

/* ------------------------------------------------------------------ */
/* Leaving quickly                                                     */

/*
 * The counterpart to the app's Safe Exit.
 *
 * It replaces the page rather than pushing one, so the back button does not
 * come back here, and it empties both stores on the way out so a session
 * cannot be resumed by whoever picks the machine up next. The page says it
 * cannot clear browser history, because it cannot.
 */
function leaveNow() {
    try {
        window.sessionStorage.clear();
        window.localStorage.clear();
    } catch {
        /* private mode refuses; leaving still matters more */
    }

    window.location.replace('https://www.google.com');
}

function wireLeave() {
    document.getElementById('leave')?.addEventListener('click', leaveNow);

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
        if (now - last < 1000) leaveNow();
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
            text: t(s.key),
            'aria-current': on ? 'page' : null,
        }));

        tabs.appendChild(h('a.tab', {
            href: `#${s.to}`,
            text: t(s.key),
            'aria-current': on ? 'page' : null,
        }));
    }
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */

/** Wraps a screen so it cannot be reached without a session. */
function guard(view) {
    return async (ctx) => {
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

setNotFound(() => {
    go(session.signedIn() ? '/learn' : '/', { replace: true });
});

/* ------------------------------------------------------------------ */

window.addEventListener('tc:signed-out', () => {
    drawChrome();
    toast(t('web.signedOut'), 'bad');
    go('/', { replace: true });
});

window.addEventListener('tc:locale', drawChrome);

async function start() {
    wireLeave();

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

    drawChrome();
    await startRouter();
}

void start();
