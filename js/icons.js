/**
 * The icon set.
 *
 * Drawn here rather than pulled from a library: twelve shapes do not
 * justify a dependency, and a font or a sprite is one more request on a
 * connection that is already the slowest thing about this.
 *
 * All on a 24 grid, all stroked rather than filled, so one `currentColor`
 * and one stroke width keeps them a set instead of a collection.
 */

const PATHS = {
    learn: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z', 'M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z'],
    journal: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h6', 'M9 16h4'],
    track: ['M3 13h3l2.5-6 3.5 12 3-9 2 3h4'],
    profile: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
    logout: ['M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3', 'M15.5 15.5 19 12l-3.5-3.5', 'M19 12H9'],
    leave: ['M12 4v9', 'M7.5 6.3a7.5 7.5 0 1 0 9 0'],
    arrow: ['M5 12h13', 'M12.5 6.5 19 12l-6.5 5.5'],
    spark: ['M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3 10.1 12.8 4.5 10.9 10.1 9z'],
    /* Finished: a tick inside a ring, which is the one shape nobody has
       to be taught. */
    check: ['M12 21.2a9.2 9.2 0 1 0 0-18.4 9.2 9.2 0 0 0 0 18.4z', 'M7.9 12.2l2.7 2.7 5.5-5.6'],

    /* Earned: a medal, ribbons and all. A five point star was standing in
       for this and read as a rating rather than an award. */
    badge: [
        'M8.7 2.6 6.2 8.7',
        'M15.3 2.6 17.8 8.7',
        'M12 21.6a6.7 6.7 0 1 0 0-13.4 6.7 6.7 0 0 0 0 13.4z',
        'M9.6 15l1.7 1.7 3.4-3.5',
    ],
    shield: ['M12 3.5 19 6v5.5c0 4-3 7.3-7 9-4-1.7-7-5-7-9V6z'],
    pen: ['M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z'],
    clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7.5V12l3 1.8'],
};

const NS = 'http://www.w3.org/2000/svg';

/** icon('learn') -> an inline svg, sized by CSS. */
export function icon(name, extraClass) {
    const svg = document.createElementNS(NS, 'svg');

    svg.setAttribute('class', extraClass ? `icon ${extraClass}` : 'icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    for (const d of PATHS[name] || PATHS.spark) {
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', d);
        svg.appendChild(path);
    }

    return svg;
}

export const ICON_NAMES = Object.keys(PATHS);
