/**
 * Offline.
 *
 * The phone keeps lessons and sends what you wrote when a signal returns.
 * The browser could not, which on the connections this is read over was
 * the difference between a curriculum and a spinner. This closes most of
 * that gap.
 *
 * What is cached
 * --------------
 * The app itself, and the curriculum. A lesson opened once stays readable
 * with no signal, which is the whole point: people read in a clinic
 * waiting room and finish on a bus.
 *
 * What is never cached, and why it matters more
 * ---------------------------------------------
 * Journal entries, mood check-ins, the account, anything under /auth. Not
 * because they are hard, but because the Cache API writes to disk, and a
 * cached journal response on a shared library machine outlives the session
 * it belonged to. Lessons are the same for everybody and identify nobody.
 * Somebody's writing is neither.
 *
 * So the list below is an allow-list, not a block-list. A new private
 * endpoint added later is uncached by default, which is the direction the
 * mistake should fall in.
 */

const VERSION = 'tc-3';
const SHELL = `${VERSION}-shell`;
const LESSONS = `${VERSION}-lessons`;

const PRECACHE = [
    './',
    'index.html',
    'css/app.css',
    'js/app.js',
    'js/api.js',
    'js/store.js',
    'js/lock.js',
    'js/i18n.js',
    'js/router.js',
    'js/progress.js',
    'js/icons.js',
    'js/ui.js',
    'js/richtext.js',
    'js/views/auth.js',
    'js/views/lock.js',
    'js/views/learn.js',
    'js/views/consult.js',
    'js/views/notfound.js',
    'js/views/journal.js',
    'js/views/mood.js',
    'js/views/profile.js',
    'i18n/en.json',
    'favicon.svg',
    'manifest.webmanifest',
];

const API = 'https://api.traumacompendium.org';

/** The only API paths allowed anywhere near the disk. */
const CACHEABLE = [
    '/api/v1/learning/levels',
    '/api/v1/learning/lessons/',
    '/api/v1/learning/progress',
    '/api/v1/features',
];

function mayCache(url) {
    if (url.origin !== API) return false;
    return CACHEABLE.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(SHELL);

        // Individually, so one 404 during a part-finished upload does not
        // throw away the whole install and leave no offline support at all.
        await Promise.all(PRECACHE.map((path) => cache.add(path).catch(() => {})));

        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (!name.startsWith(VERSION)) await caches.delete(name);
        }

        await self.clients.claim();
    })());
});

/**
 * Sign-out empties the lesson cache too.
 *
 * Not because lessons are private, but because the next person on this
 * machine should meet an app that knows nothing, and a curriculum that
 * appears instantly without a sign-in reads as somebody still being in.
 */
self.addEventListener('message', (event) => {
    if (event.data === 'tc:forget') {
        event.waitUntil(caches.delete(LESSONS));
    }
});

self.addEventListener('fetch', (event) => {
    const { request } = event;

    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // The page itself: network first so a deploy is picked up, cache as
    // the fallback so there is something to open on a dead connection.
    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                return await fetch(request);
            } catch {
                return (await caches.match('index.html')) || Response.error();
            }
        })());
        return;
    }

    if (url.origin === self.location.origin) {
        event.respondWith((async () => {
            const cached = await caches.match(request);

            const live = fetch(request).then((res) => {
                if (res.ok) void caches.open(SHELL).then((c) => c.put(request, res.clone()));
                return res;
            }).catch(() => null);

            // Cached first so the app opens at once, with the network
            // quietly replacing it for next time.
            return cached || (await live) || Response.error();
        })());
        return;
    }

    if (mayCache(url)) {
        event.respondWith((async () => {
            try {
                const res = await fetch(request);

                // Only a real answer. A 401 cached here would be served
                // back after the session was repaired.
                if (res.ok) {
                    const cache = await caches.open(LESSONS);
                    void cache.put(request, res.clone());
                }

                return res;
            } catch {
                const cached = await caches.match(request);
                if (cached) return cached;

                return new Response(
                    JSON.stringify({ error: { code: 'offline', message: 'offline' } }),
                    { status: 503, headers: { 'Content-Type': 'application/json' } },
                );
            }
        })());
    }

    // Everything else, the journal and the account included, goes to the
    // network untouched and is never written down.
});
