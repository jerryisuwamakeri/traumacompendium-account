/**
 * The icon set.
 *
 * Drawn here rather than pulled from a library: a dozen shapes do not
 * justify a dependency, and a font or a sprite is one more request on a
 * connection that is already the slowest thing about this.
 *
 * Two kinds, on one 24 grid.
 *
 * Most are outlines: one currentColor, one stroke width, so they read as
 * a set rather than a collection. Navigation and affordances are outlines
 * because they are furniture, and furniture should not shout.
 *
 * A few are solid. A state somebody has earned is not furniture, and an
 * outlined tick at twenty pixels is a hairline ring with a hairline tick
 * inside it: thin, grey, and easy to mistake for a disabled control. The
 * solid ones fill with currentColor and knock the mark out in
 * --icon-knockout, which each context sets to whatever it sits on.
 */

const NS = 'http://www.w3.org/2000/svg';

const OUTLINE = {
    learn: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z', 'M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z'],
    journal: ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h6', 'M9 16h4'],
    track: ['M3 13h3l2.5-6 3.5 12 3-9 2 3h4'],
    profile: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
    logout: ['M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3', 'M15.5 15.5 19 12l-3.5-3.5', 'M19 12H9'],
    /* Safe Exit. A plain door, deliberately not the sign-out arrow: they
       do different things and must not be mistaken for each other. */
    door: ['M6.5 3h11v18h-11z', 'M14.6 12.6a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4z'],
    arrow: ['M5 12h13', 'M12.5 6.5 19 12l-6.5 5.5'],
    /* The fallback, and only the fallback. icon() draws this when it is
       handed a name that does not exist, so a typo shows as a shape
       rather than an empty box on a live screen. */
    spark: ['M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3 10.1 12.8 4.5 10.9 10.1 9z'],
    shield: ['M12 3.5 19 6v5.5c0 4-3 7.3-7 9-4-1.7-7-5-7-9V6z'],
    pen: ['M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z'],
    clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7.5V12l3 1.8'],
    phone: ['M6.8 3.5 4.3 4.1a1.8 1.8 0 0 0-1.3 2.1C4.3 13.4 10.6 19.7 17.8 21a1.8 1.8 0 0 0 2.1-1.3l.6-2.5-4.1-1.7-1.7 2a13.8 13.8 0 0 1-5.2-5.2l2-1.7z'],
    chat: ['M20 13.5A3.5 3.5 0 0 1 16.5 17H9l-4 3.5V7.5A3.5 3.5 0 0 1 8.5 4h8A3.5 3.5 0 0 1 20 7.5z'],
};

/*
 * Solid marks: a filled body, then the mark cut out of it.
 *
 * The knockout is a stroke in --icon-knockout rather than a second fill,
 * because a stroked tick keeps its weight at any size while a filled one
 * closes up as it shrinks.
 */
const SOLID = {
    /** Finished. */
    check: {
        body: ['M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2z'],
        mark: ['M7.7 12.3 10.6 15.2 16.3 9.2'],
        width: 2.3,
    },

    /** Earned: a medal on a ribbon. */
    badge: {
        body: [
            'M8.4 14.9 6.3 21.9l4-1.9L12 21.7l1.7-1.7 4 1.9-2.1-7z',
            'M12 2.3a7.1 7.1 0 1 0 0 14.2 7.1 7.1 0 0 0 0-14.2z',
        ],
        mark: ['M9.1 9.5 11.2 11.6 14.9 7.6'],
        width: 2,
    },
};

function node(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
}

/** icon('learn') or icon('check') -> an inline svg, sized by CSS. */
export function icon(name, extraClass) {
    const solid = SOLID[name];

    const svg = node('svg', {
        class: `icon${solid ? ' icon--solid' : ''}${extraClass ? ` ${extraClass}` : ''}`,
        viewBox: '0 0 24 24',
        'aria-hidden': 'true',
        focusable: 'false',
    });

    if (solid) {
        for (const d of solid.body) {
            svg.appendChild(node('path', { d, fill: 'currentColor', stroke: 'none' }));
        }

        for (const d of solid.mark) {
            svg.appendChild(node('path', {
                d,
                fill: 'none',
                stroke: 'var(--icon-knockout, #fff)',
                'stroke-width': solid.width,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
            }));
        }

        return svg;
    }

    for (const d of OUTLINE[name] || OUTLINE.spark) {
        svg.appendChild(node('path', { d }));
    }

    return svg;
}

export const ICON_NAMES = [...Object.keys(OUTLINE), ...Object.keys(SOLID)];
