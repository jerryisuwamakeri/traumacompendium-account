/**
 * What the browser remembers.
 *
 * Two stores, deliberately different.
 *
 * The session (tokens, who you are) lives in sessionStorage, so closing the
 * tab ends it. This is a site people will open on a shared or borrowed
 * computer, and a signed-in account left behind in a library browser is the
 * whole threat model of the product. "Keep me signed in" moves it to
 * localStorage, and the sign-in screen says plainly what that means.
 *
 * Preferences (language, theme, whether a notice was dismissed) always live
 * in localStorage. Nothing in them identifies anybody.
 */

const SESSION_KEYS = ['access_token', 'refresh_token', 'user'];
const PERSIST_FLAG = 'tc.persist';

function safe(store) {
    // Private windows and blocked site data throw on access rather than
    // returning null, so every call is wrapped. The app works without any
    // of it; the reader just signs in again.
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
                /* nothing to do, and nothing worth telling the reader */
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

function persistent() {
    return local.get(PERSIST_FLAG) === '1';
}

function active() {
    return persistent() ? local : temp;
}

export const session = {
    get(key) {
        // Read both: the flag can be turned off while a session is open.
        return temp.get(key) ?? local.get(key);
    },

    set(key, value) {
        active().set(key, value);
    },

    setTokens(pair) {
        if (!pair) return;
        const store = active();
        store.set('access_token', pair.access_token || '');
        store.set('refresh_token', pair.refresh_token || '');
        store.set('access_expires_at', pair.access_expires_at || '');
    },

    setUser(user) {
        try {
            active().set('user', JSON.stringify(user));
        } catch {
            /* ignore */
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
        return Boolean(this.get('access_token'));
    },

    /** True when the reader asked to stay signed in on this machine. */
    remembered: persistent,

    remember(on) {
        if (on) {
            local.set(PERSIST_FLAG, '1');
            // Carry anything already issued across, so ticking the box
            // after signing in does not require signing in again.
            for (const key of SESSION_KEYS) {
                const v = temp.get(key);
                if (v) local.set(key, v);
            }
        } else {
            local.remove(PERSIST_FLAG);
            for (const key of SESSION_KEYS) {
                const v = local.get(key);
                if (v) temp.set(key, v);
                local.remove(key);
            }
        }
    },

    clear() {
        for (const key of [...SESSION_KEYS, 'access_expires_at']) {
            temp.remove(key);
            local.remove(key);
        }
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
