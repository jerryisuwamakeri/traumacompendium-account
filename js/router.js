/**
 * Hash routing.
 *
 * Hashes rather than the History API, because this is uploaded to a folder
 * on shared hosting with no terminal. A real path needs a rewrite rule, and
 * a rewrite rule that is not there means every refresh on /journal is a 404
 * that nobody can debug from a file manager.
 *
 * It also means the server never sees which screen somebody is on. The path
 * after # is not sent in the request, so it is in no access log anywhere.
 */

const routes = [];
let notFound = null;
let current = null;

export function route(pattern, handler, options = {}) {
    // '/lesson/:id' becomes a regex with a named group.
    const names = [];
    const source = pattern.replace(/:([a-zA-Z]+)/g, (_, name) => {
        names.push(name);
        return '([^/]+)';
    });

    routes.push({ regex: new RegExp(`^${source}$`), names, handler, ...options });
}

export function setNotFound(handler) {
    notFound = handler;
}

export function path() {
    return (window.location.hash || '#/').slice(1) || '/';
}

export function go(to, { replace = false } = {}) {
    const next = `#${to}`;

    if (window.location.hash === next) {
        resolve();
        return;
    }

    if (replace) window.location.replace(next);
    else window.location.hash = next;
}

export function current_() {
    return current;
}

export async function resolve() {
    const here = path();
    const [pathname, search] = here.split('?');
    const query = Object.fromEntries(new URLSearchParams(search || ''));

    for (const r of routes) {
        const match = r.regex.exec(pathname);
        if (!match) continue;

        const params = {};
        r.names.forEach((name, i) => {
            params[name] = decodeURIComponent(match[i + 1]);
        });

        current = { pattern: r.regex, pathname, params, query, meta: r };

        await r.handler({ params, query, route: r });
        return;
    }

    if (notFound) await notFound({ pathname });
}

/** Set by the app so every hash change can show the bar. */
let onNavigate = resolve;

export function setNavigator(fn) {
    onNavigate = fn;
}

export function startRouter() {
    window.addEventListener('hashchange', () => {
        void onNavigate();
    });

    return onNavigate();
}
