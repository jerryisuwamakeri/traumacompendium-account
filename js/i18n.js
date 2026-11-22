/**
 * The interface in the reader's own language.
 *
 * The catalogues are the app's, copied rather than rewritten, so a sentence
 * reads the same on the phone and in the browser. English is the fallback
 * for any key a catalogue has not got yet, which is what makes a half
 * translated language safe to offer rather than something to hide.
 *
 * One file is fetched, not eight. 350KB of catalogues on a connection
 * measured in kilobytes is a minute of staring at nothing.
 */

import { prefs } from './store.js';

export const LANGUAGES = [
    { code: 'en', native: 'English', invitation: 'Continue in English' },
    { code: 'pcm', native: 'Naijá', invitation: 'Make we dey yarn for Pidgin' },
    { code: 'ha', native: 'Hausa', invitation: 'Mu yi magana da Hausa' },
    { code: 'yo', native: 'Yorùbá', invitation: 'Jẹ́ ká sọ Yorùbá' },
    { code: 'ig', native: 'Igbo', invitation: 'Ka anyị sụọ Igbo' },
    { code: 'sw', native: 'Kiswahili', invitation: 'Tuzungumze kwa Kiswahili' },
    { code: 'fr', native: 'Français', invitation: 'Parlons en français' },
    { code: 'ar', native: 'العربية', invitation: 'لنتحدث بالعربية', rtl: true },
];

const CODES = LANGUAGES.map((l) => l.code);

let english = {};
let current = {};
let code = 'en';

export function locale() {
    return code;
}

export function isRtl() {
    return Boolean(LANGUAGES.find((l) => l.code === code)?.rtl);
}

async function fetchCatalogue(wanted) {
    const res = await fetch(`i18n/${wanted}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`catalogue ${wanted}`);
    return res.json();
}

/** Loads English once, then the chosen language over the top of it. */
export async function setLocale(wanted) {
    const next = CODES.includes(wanted) ? wanted : 'en';

    if (!Object.keys(english).length) {
        english = await fetchCatalogue('en');
    }

    current = next === 'en' ? english : { ...english, ...(await fetchCatalogue(next).catch(() => ({}))) };
    code = next;

    prefs.set('locale', next);

    document.documentElement.lang = next;
    document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';

    window.dispatchEvent(new CustomEvent('tc:locale'));
}

export async function startLocale() {
    const saved = prefs.get('locale');
    if (saved) return setLocale(saved);

    // What the browser asks for, if we have it. Nobody should have to pick
    // their own language out of a list before they can read anything.
    const asked = (navigator.languages || [navigator.language || 'en'])
        .map((l) => String(l).toLowerCase().split('-')[0])
        .find((l) => CODES.includes(l));

    return setLocale(asked || 'en');
}

/**
 * A string, with {braces} filled in.
 *
 * A missing key returns the key itself rather than an empty space, so a gap
 * is visible in testing instead of silently reading as a design choice.
 */
export function t(key, vars) {
    let out = current[key] ?? english[key] ?? key;

    if (vars) {
        for (const [name, value] of Object.entries(vars)) {
            out = out.split(`{${name}}`).join(String(value));
        }
    }

    return out;
}
