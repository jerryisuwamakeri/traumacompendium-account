/**
 * What the browser remembers, and for how long.
 *
 * Three states, not two.
 *
 *   No PIN, no "stay signed in"  tokens in sessionStorage; closing the tab
 *                                ends the session. The safe default.
 *   No PIN, "stay signed in"     tokens in localStorage. Convenient, and
 *                                plainly worse on a shared machine, which
 *                                is what the checkbox says.
 *   PIN set                      the refresh token is sealed in the vault
 *                                under a key derived from the PIN, and is
 *                                never on disk in readable form. The access
 *                                token lives in memory only and goes when
 *                                the tab does or when the screen locks.
 *
 * The third is the one worth having. It is the only arrangement where
 * leaving the machine signed in is not a risk, because what is left behind
 * cannot be read without the PIN.
 *
 * Access tokens are read from memory first in every case. A token that the
 * page already holds does not need to be written down.
 */

import * as vault from './lock.js';

const KEYS = ['access_token', 'refresh_token', 'user'];
const PERSIST_FLAG = 'tc.persist';

const mem = { access_token: null, refresh_token: null };

function safe(store) {
    return {
        get(key) {
            try {
                return store.getItem(key);
            } catch {
                return null;
            }
        },
        set(key, value) {
            try {
                store.setItem(key, value);
            } catch {
                /* private mode, blocked site data: the app still works */
            }
        },
        remove(key) {
            try {
                store.removeItem(key);
            } catch {
                /* as above */
            }
        },
    };
}

const local = safe(window.localStorage);
const temp = safe(window.sessionStorage);

const persistent = () => local.get(PERSIST_FLAG) === '1';
const active = () => (persistent() ? local : temp);

export const session = {
    get(key) {
        if (key in mem && mem[key]) return mem[key];
        return temp.get(key) ?? local.get(key);
    },

    setTokens(pair) {
        if (!pair) return;

        mem.access_token = pair.access_token || null;
        mem.refresh_token = pair.refresh_token || null;

        if (vault.hasPin()) {
            // Nothing readable touches disk. The vault is re-sealed on
            // every rotation, or the next unlock would open a session the
            // server has already retired.
            void vault.reseal(pair.refresh_token || '');
            return;
        }

        const store = active();
        store.set('access_token', pair.access_token || '');
        store.set('refresh_token', pair.refresh_token || '');
    },

    /** After an unlock: the token came out of the vault, not a store. */
    adoptRefresh(token) {
        mem.refresh_token = token;
    },

    setUser(user) {
        try {
            const json = JSON.stringify(user);
            if (vault.hasPin()) temp.set('user', json);
            else active().set('user', json);
        } catch {
            /* a missing cached name costs one request, nothing more */
        }
    },

    user() {
        const raw = this.get('user');
        if (!raw) return null;

        try {
            return JSON.parse(raw);
        } catch {
            return null;
        }
    },

    signedIn() {
        return Boolean(this.get('access_token') || this.get('refresh_token'));
    },

    /** A PIN is set but this tab has not opened it yet. */
    needsUnlock() {
        return vault.hasPin() && !vault.isUnlocked() && !mem.refresh_token;
    },

    remembered: persistent,

    remember(on) {
        if (vault.hasPin()) return;

        if (on) {
            local.set(PERSIST_FLAG, '1');
            for (const key of KEYS) {
                const v = temp.get(key);
                if (v) local.set(key, v);
            }
        } else {
            local.remove(PERSIST_FLAG);
            for (const key of KEYS) {
                const v = local.get(key);
                if (v) temp.set(key, v);
                local.remove(key);
            }
        }
    },

    /** Drops the keys from memory. The vault stays; the PIN reopens it. */
    lockNow() {
        mem.access_token = null;
        mem.refresh_token = null;
        vault.lock();
        temp.remove('access_token');
        temp.remove('refresh_token');
    },

    clear() {
        mem.access_token = null;
        mem.refresh_token = null;

        for (const key of [...KEYS, 'access_expires_at']) {
            temp.remove(key);
            local.remove(key);
        }

        // Signing out takes the vault with it. A PIN that opens onto a
        // revoked token is a locked door into an empty room, and somebody
        // would reasonably read it as still being signed in.
        vault.removePin();
    },
};

export const prefs = {
    get(key, fallback = null) {
        return local.get(`tc.${key}`) ?? fallback;
    },
    set(key, value) {
        local.set(`tc.${key}`, String(value));
    },
};
