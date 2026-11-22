/**
 * A PIN that actually locks something.
 *
 * I said a browser had no equivalent of the phone's keychain and that a PIN
 * in localStorage was a lock with the key taped to it. The first half is
 * true and the second half was lazy: nothing says the PIN has to be stored.
 *
 * What is stored is the refresh token, encrypted under a key derived from
 * the PIN. The PIN itself is never written anywhere. A wrong PIN does not
 * fail a comparison, it fails to decrypt, because AES-GCM's tag will not
 * verify. There is nothing on disk to compare against and nothing to edit.
 *
 * What this is honestly worth
 * ---------------------------
 * A six digit PIN is a million possibilities. Against somebody who copies
 * the vault off the machine and attacks it offline with a GPU, key
 * stretching buys hours, not years. Say that plainly rather than implying
 * otherwise.
 *
 * What makes it hold anyway is the API, not the arithmetic: refresh tokens
 * rotate and can be spent exactly once. The moment the real reader unlocks
 * and refreshes, every older refresh token dies, so a copied vault is
 * worthless from that point on whether or not it is ever cracked. The
 * window is the time between the theft and the owner's next sign-in.
 *
 * Against what it is actually for, somebody picking up a shared library
 * machine and clicking around, it is complete.
 */

const VAULT = 'tc.vault';
const GUESSES = 'tc.guesses';

/* 600,000 is the OWASP figure for PBKDF2-HMAC-SHA256. It costs a cheap
 * Android phone about a second, which is the right price to pay once per
 * unlock and a painful one to pay a million times. */
const ITERATIONS = 600000;

export const MIN_PIN = 6;

/** The derived key, held while unlocked so rotation needs no re-entry. */
let liveKey = null;

function read(key) {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function write(key, value) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        /* a vault we cannot write is a vault we do not claim to have */
    }
}

function drop(key) {
    try {
        window.localStorage.removeItem(key);
    } catch {
        /* ignore */
    }
}

const b64 = {
    to: (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))),
    from: (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)),
};

export function available() {
    // Subtle crypto exists only in a secure context. Over plain http there
    // is no vault, and the app says so rather than pretending to lock.
    return Boolean(window.isSecureContext && window.crypto && window.crypto.subtle);
}

export function hasPin() {
    return Boolean(read(VAULT));
}

export function isUnlocked() {
    return liveKey !== null;
}

async function deriveKey(pin, salt) {
    const material = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(pin),
        'PBKDF2',
        false,
        ['deriveKey'],
    );

    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
        material,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    );
}

async function seal(key, salt, plaintext) {
    const iv = crypto.getRandomValues(new Uint8Array(12));

    const ct = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        new TextEncoder().encode(plaintext),
    );

    write(VAULT, JSON.stringify({
        v: 1,
        it: ITERATIONS,
        salt: b64.to(salt),
        iv: b64.to(iv),
        ct: b64.to(ct),
    }));
}

/* ------------------------------------------------------------------ */
/* Guessing gets slower                                                */

function attempts() {
    const raw = read(GUESSES);

    try {
        return raw ? JSON.parse(raw) : { n: 0, until: 0 };
    } catch {
        return { n: 0, until: 0 };
    }
}

/** Seconds still to wait, or 0. */
export function waitingFor() {
    const { until } = attempts();
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

function noteFailure() {
    const state = attempts();
    state.n += 1;

    // Nothing for the first few, then a wait that doubles. A slower pad is
    // not a weaker lock, and locking somebody out of their own journal for
    // mistyping is its own harm.
    if (state.n >= 4) {
        const seconds = Math.min(300, 15 * 2 ** (state.n - 4));
        state.until = Date.now() + seconds * 1000;
    }

    write(GUESSES, JSON.stringify(state));
}

function noteSuccess() {
    drop(GUESSES);
}

/* ------------------------------------------------------------------ */

export class LockError extends Error {
    constructor(reason, seconds = 0) {
        super(reason);
        this.reason = reason;
        this.seconds = seconds;
    }
}

/** Turns the PIN on, sealing the refresh token under it. */
export async function setPin(pin, refreshToken) {
    if (!available()) throw new LockError('unavailable');
    if (String(pin).length < MIN_PIN) throw new LockError('tooShort');

    const salt = crypto.getRandomValues(new Uint8Array(16));
    liveKey = await deriveKey(pin, salt);

    await seal(liveKey, salt, refreshToken);
    noteSuccess();
}

/** Opens the vault, returning the refresh token inside it. */
export async function unlock(pin) {
    const waiting = waitingFor();
    if (waiting > 0) throw new LockError('waiting', waiting);

    const raw = read(VAULT);
    if (!raw) throw new LockError('noVault');

    const vault = JSON.parse(raw);
    const salt = b64.from(vault.salt);

    const key = await crypto.subtle.importKey(
        'raw',
        await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt,
                iterations: vault.it || ITERATIONS,
                hash: 'SHA-256',
            },
            await crypto.subtle.importKey(
                'raw',
                new TextEncoder().encode(pin),
                'PBKDF2',
                false,
                ['deriveBits'],
            ),
            256,
        ),
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt'],
    );

    let plain;

    try {
        plain = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: b64.from(vault.iv) },
            key,
            b64.from(vault.ct),
        );
    } catch {
        // The tag did not verify. That is the whole check: there is no
        // stored hash of the PIN to compare against, and so nothing an
        // attacker can tamper with to skip it.
        noteFailure();
        const now = waitingFor();
        throw new LockError(now > 0 ? 'waiting' : 'wrong', now);
    }

    liveKey = key;
    noteSuccess();

    return new TextDecoder().decode(plain);
}

/**
 * Re-seals after the server rotates the refresh token.
 *
 * Called on every refresh while unlocked. Without it the vault would hold
 * a token that has already been spent, and the next unlock would open onto
 * a dead session.
 */
export async function reseal(refreshToken) {
    if (!liveKey) return;

    const raw = read(VAULT);
    if (!raw) return;

    try {
        await seal(liveKey, b64.from(JSON.parse(raw).salt), refreshToken);
    } catch {
        /* the session survives; the next unlock will ask again */
    }
}

/** Forgets the derived key without touching the vault. */
export function lock() {
    liveKey = null;
}

export function removePin() {
    liveKey = null;
    drop(VAULT);
    drop(GUESSES);
}
