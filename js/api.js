/**
 * The API client.
 *
 * Everything that talks to api.traumacompendium.org goes through here, so
 * there is one place that knows about the envelope, the Bearer token, the
 * refresh dance and what an offline failure looks like.
 */

import { session } from './store.js';
import * as progress from './progress.js';

export const BASE = 'https://api.traumacompendium.org/api/v1';

export class ApiError extends Error {
    constructor(message, { status = 0, code = '', fields = null, offline = false } = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.fields = fields;
        this.offline = offline;
    }
}

/*
 * One refresh at a time.
 *
 * Four requests can fail with 401 in the same tick. Without this they each
 * start a refresh, and because refresh tokens rotate, the first one to land
 * invalidates the other three and signs the reader out in the middle of a
 * sentence. They wait on the same promise instead.
 */
let refreshing = null;

async function refreshTokens() {
    const refresh = session.get('refresh_token');
    if (!refresh) return false;

    if (!refreshing) {
        refreshing = (async () => {
            try {
                const res = await fetch(`${BASE}/auth/refresh`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ refresh_token: refresh }),
                });

                if (!res.ok) return false;

                const body = await res.json();

                // setTokens re-seals the vault when a PIN is set, so the
                // rotation and the thing on disk never drift apart.
                session.setTokens(body.data);
                return true;
            } catch {
                // A refresh that failed on the network is not an expired
                // session. Say no, but leave the tokens alone.
                return false;
            } finally {
                refreshing = null;
            }
        })();
    }

    return refreshing;
}

function url(path, query) {
    const u = new URL(BASE + path);

    for (const [k, v] of Object.entries(query || {})) {
        if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, v);
    }

    return u.toString();
}

async function parse(res) {
    if (res.status === 204) return null;

    const text = await res.text();
    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        throw new ApiError('The server sent something we could not read.', { status: res.status });
    }
}

/**
 * One request, with the token attached and one retry after a refresh.
 *
 * `retry` is false on the second attempt so a 401 that survives a refresh
 * ends the session instead of looping.
 */
async function send(method, path, { body, query, auth = true, raw = false, retry = true } = {}) {
    const headers = { Accept: 'application/json' };
    let payload;

    if (body instanceof FormData) {
        payload = body;
    } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }

    if (auth) {
        const token = session.get('access_token');
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    let res;

    progress.start();

    try {
        res = await fetch(url(path, query), { method, headers, body: payload });
    } catch {
        // fetch only rejects on a network fault, never on a status, so this
        // is the one place where "no connection" is distinguishable.
        throw new ApiError('No connection. Check your network and try again.', { offline: true });
    } finally {
        progress.done();
    }

    if (res.status === 401 && auth && retry) {
        const ok = await refreshTokens();

        if (ok) {
            return send(method, path, { body, query, auth, raw, retry: false });
        }

        session.clear();
        window.dispatchEvent(new CustomEvent('tc:signed-out'));
        throw new ApiError('Your session has ended. Please sign in again.', { status: 401 });
    }

    if (raw) {
        if (!res.ok) throw new ApiError('That could not be loaded.', { status: res.status });
        return res;
    }

    const parsed = await parse(res);

    if (!res.ok) {
        const err = (parsed && parsed.error) || {};

        throw new ApiError(err.message || 'Something went wrong. Please try again.', {
            status: res.status,
            code: err.code || '',
            fields: err.fields || null,
        });
    }

    // 204 has no envelope at all, by design on this API.
    return parsed === null ? null : parsed.data;
}

export const api = {
    get: (path, opts) => send('GET', path, opts),
    post: (path, body, opts) => send('POST', path, { ...opts, body }),
    patch: (path, body, opts) => send('PATCH', path, { ...opts, body }),
    del: (path, body, opts) => send('DELETE', path, { ...opts, body }),

    /** The paginated shape: data plus meta, which `send` drops. */
    async list(path, query) {
        progress.start();

        const res = await fetch(url(path, query), {
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${session.get('access_token') || ''}`,
            },
        }).catch(() => {
            throw new ApiError('No connection. Check your network and try again.', { offline: true });
        }).finally(() => {
            progress.done();
        });

        if (res.status === 401) {
            const ok = await refreshTokens();
            if (ok) return api.list(path, query);

            session.clear();
            window.dispatchEvent(new CustomEvent('tc:signed-out'));
            throw new ApiError('Your session has ended. Please sign in again.', { status: 401 });
        }

        const body = await parse(res);

        if (!res.ok) {
            const err = (body && body.error) || {};
            throw new ApiError(err.message || 'That could not be loaded.', { status: res.status });
        }

        return { items: (body && body.data) || [], meta: (body && body.meta) || {} };
    },

    /**
     * The avatar, as a blob URL.
     *
     * It is an authenticated route, so it cannot be the src of an img tag:
     * an img request carries no Authorization header. Fetching it and
     * handing over an object URL is the only way, and it is also why the
     * API has to send Cross-Origin-Resource-Policy: cross-origin.
     */
    async avatarUrl() {
        try {
            const res = await send('GET', '/users/me/avatar', { raw: true });
            return URL.createObjectURL(await res.blob());
        } catch {
            return null;
        }
    },
};
