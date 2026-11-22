/**
 * The bar across the top.
 *
 * Counted, not timed. It starts when the first request goes out and
 * finishes when the last one comes back, so it is telling the truth about
 * work in flight rather than animating for a fixed interval and hoping.
 *
 * It creeps toward ninety and stops, because the one thing it cannot know
 * is how much is left. A bar that reaches the end and sits there is worse
 * than one that is visibly still going.
 *
 * Nothing shows for the first 180ms. Most of these calls come back faster
 * than that on a good connection, and a bar that flashes on every tap is
 * noise rather than reassurance.
 */

const APPEAR_AFTER = 180;
const CEILING = 0.92;

let host = null;
let bar = null;

let inFlight = 0;
let value = 0;
let frame = null;
let appearTimer = null;
let hideTimer = null;

function elements() {
    if (!host) {
        host = document.getElementById('progress');
        bar = host ? host.firstElementChild : null;
    }

    return bar;
}

function paint() {
    const el = elements();
    if (el) el.style.setProperty('width', `${(value * 100).toFixed(1)}%`);
}

function creep() {
    frame = requestAnimationFrame(() => {
        // Eases toward the ceiling, so it slows as it goes: fast while
        // there is obviously progress to make, patient once there is not.
        value += (CEILING - value) * 0.035;
        paint();

        if (inFlight > 0) creep();
        else frame = null;
    });
}

function appear() {
    const el = elements();
    if (!el) return;

    host.classList.add('is-on');
    value = 0.08;
    paint();
    creep();
}

/** One more thing is happening. */
export function start() {
    inFlight += 1;
    if (inFlight > 1) return;

    clearTimeout(hideTimer);
    clearTimeout(appearTimer);

    appearTimer = setTimeout(appear, APPEAR_AFTER);
}

/** One fewer. The bar finishes only when nothing is left. */
export function done() {
    inFlight = Math.max(0, inFlight - 1);
    if (inFlight > 0) return;

    clearTimeout(appearTimer);

    if (frame) {
        cancelAnimationFrame(frame);
        frame = null;
    }

    const el = elements();
    if (!el || !host.classList.contains('is-on')) return;

    value = 1;
    paint();

    // Let the fill reach the end before the whole thing fades, or it
    // disappears mid stride and reads as a failure.
    hideTimer = setTimeout(() => {
        host.classList.remove('is-on');

        // Reset only once it is invisible, so the width does not snap
        // back to nothing in view.
        setTimeout(() => {
            value = 0;
            paint();
        }, 240);
    }, 220);
}

/** For a failure that should not leave the bar hanging. */
export function reset() {
    inFlight = 0;
    done();
}
