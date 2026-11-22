/**
 * h() and field(), against a DOM small enough to run in Node.
 *
 * Written because clicking New entry did nothing. field() was handing a
 * textarea a type, textarea.type is readonly, module code is strict, so
 * the assignment threw and took the whole screen with it. No checker
 * caught it: the keys were right, the imports were right, the classes
 * were right, and the file parsed.
 *
 *   node tools/test-ui.mjs
 */

// A constructor, because h() does `child instanceof Node`. Stub nodes
// are made to inherit from it so that test is meaningful rather than
// merely survivable.
function Node() {}
Node.TEXT_NODE = 3;
Node.ELEMENT_NODE = 1;
globalThis.Node = Node;

const READONLY = {
    textarea: ['type'],
    input: [],
    a: [],
    div: [],
};

function makeElement(tag) {
    const el = Object.assign(Object.create(Node.prototype), {
        tagName: tag.toUpperCase(),
        children: [],
        attributes: {},
        style: { setProperty(k, v) { this[k] = v; } },
        dataset: {},
        classList: {
            _set: new Set(),
            add(...n) { n.forEach((x) => this._set.add(x)); },
            remove(...n) { n.forEach((x) => this._set.delete(x)); },
            toggle(n, on) { if (on) this._set.add(n); else this._set.delete(n); },
            contains(n) { return this._set.has(n); },
        },
        listeners: {},
        appendChild(child) { this.children.push(child); return child; },
        setAttribute(k, v) {
            this.attributes[k] = String(v);
            // A real DOM keeps class, className and classList in step.
            // Without this the stub agrees with code the browser would
            // disagree with, which is worse than no stub.
            if (k === 'class') this.className = String(v);
        },
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
        focus() {},
    });

    // defineProperty, not the object literal: Object.assign copies the
    // value a getter returns, not the accessor, so className would have
    // become a dead string.
    Object.defineProperty(el, 'className', {
        get() { return [...el.classList._set].join(' '); },
        set(v) { el.classList._set = new Set(String(v).split(' ').filter(Boolean)); },
        configurable: true,
    });

    // The whole point: these exist, read as something, and refuse to be
    // written. Exactly like HTMLTextAreaElement.prototype.type.
    for (const prop of READONLY[tag] || []) {
        Object.defineProperty(el, prop, { get: () => tag, configurable: true });
    }

    // 'type' is here because a real input has a settable type property,
    // and h() prefers properties to attributes. Leaving it out made the
    // stub quietly take a different branch than the browser does.
    for (const prop of ['id', 'name', 'type', 'value', 'placeholder', 'autocomplete', 'required', 'rows', 'maxlength', 'href', 'src', 'hidden', 'disabled', 'textContent', 'title']) {
        if (!(prop in el)) el[prop] = '';
    }

    return el;
}

const progressHost = makeElement('div');
progressHost.appendChild(makeElement('span'));
progressHost.firstElementChild = progressHost.children[0];

globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 8);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

globalThis.document = {
    createElement: makeElement,
    createTextNode: (text) => Object.assign(Object.create(Node.prototype), { nodeType: 3, nodeValue: String(text) }),
    createElementNS: (_ns, tag) => makeElement(tag),
    documentElement: { lang: 'en' },
    getElementById: (id) => (id === 'progress' ? progressHost : null),
    querySelector: () => null,
    body: makeElement('body'),
    addEventListener() {},
};

globalThis.location = { hash: '#/journal/new', replace() {} };

globalThis.window = {
    location: globalThis.location,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    isSecureContext: true,
    crypto: globalThis.crypto,
    addEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
};



const { h, field } = await import('../js/ui.js');

let failures = 0;

function check(name, pass, detail) {
    console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !detail ? '' : ` -- ${detail}`}`);
    if (!pass) failures += 1;
}

// The bug, exactly.
let threw = null;
let multi = null;
try {
    multi = field('content', 'Entry content', { multiline: true, rows: 14, required: true });
} catch (e) {
    threw = e;
}

check('a multiline field builds at all', threw === null, threw && threw.message);
check('it really is a textarea', multi && multi.input.tagName === 'TEXTAREA', multi && multi.input.tagName);
check('no type was forced onto it', multi && multi.attributes?.type === undefined);
check('rows survived', multi && String(multi.input.rows) === '14', multi && String(multi.input.rows));

// And the single-line case is untouched.
const single = field('title', 'Title', { value: 'Tuesdays', maxlength: 150 });
check('a single line field is an input', single.input.tagName === 'INPUT');
check('it still gets its type', single.input.type === 'text' || single.input.attributes.type === 'text');
check('its value survived', single.input.value === 'Tuesdays');

// setError is what paints API validation onto a field.
multi.setError('Say something');
check('setError shows the message', multi.input.attributes['aria-invalid'] === 'true');
multi.setError('');
check('setError clears it', multi.input.attributes['aria-invalid'] === 'false');

// h() must survive any readonly property, not just this one.
const survived = (() => {
    try {
        const el = h('textarea', { type: 'text', rows: 3 });
        return el.tagName === 'TEXTAREA';
    } catch {
        return false;
    }
})();
check('h() survives a readonly property', survived);

// The ordinary paths still work.
const btn = h('button.btn.btn--amber', { type: 'button', text: 'Save' });
check('classes applied', btn.classList.contains('btn') && btn.classList.contains('btn--amber'));
check('text applied', btn.textContent === 'Save');

let clicked = false;
const clicker = h('button', { onclick: () => { clicked = true; } });
clicker.listeners.click[0]();
check('onclick is wired', clicked);

/* ------------------------------------------------------------------ */
/* The screen that was reported broken, rendered for real               */

const { entry } = await import('../js/views/journal.js');

const host = document.createElement('div');

let renderError = null;
try {
    await entry(host, { id: 'new' });
} catch (e) {
    renderError = e;
}

function walk(node, out = []) {
    out.push(node);
    for (const child of node.children || []) walk(child, out);
    return out;
}

const nodes = walk(host);
const tags = nodes.map((n) => n.tagName);

check('the new entry screen renders', renderError === null, renderError && renderError.message);
check('it has a textarea to write in', tags.includes('TEXTAREA'));
check('it has a title field', nodes.some((n) => n.tagName === 'INPUT' && n.name === 'title'));
check('it has at least two buttons', tags.filter((x) => x === 'BUTTON').length >= 2);
check('it has the canopy header', nodes.some((n) => n.classList && n.classList.contains('canopy')));

/* ------------------------------------------------------------------ */
/* The avatar picker                                                    */

const { avatarCard } = await import('../js/views/profile.js');

const avatar = avatarCard({ full_name: 'Grace Adeyemi', has_avatar: false });
const parts = walk(avatar);

const fileInput = parts.find((n) => n.tagName === 'INPUT' && n.type === 'file');
const label = parts.find((n) => n.tagName === 'LABEL');

check('there is a file input', Boolean(fileInput));
check('it is named avatar, as the API expects', fileInput && fileInput.name === 'avatar');

/*
 * The bug: the input carried `hidden`, the stylesheet turns that into
 * display: none, and a display: none file input cannot be opened in
 * Safari or on iOS. Nothing happened and nothing said why.
 */
check('the input is NOT hidden', fileInput && fileInput.hidden !== true);
check('it is visually hidden instead', fileInput && fileInput.classList.contains('vh'));

check('a label points at it', Boolean(label) && label.attributes.for === fileInput.id);
check('the label has a caption', Boolean(label) && walk(label).length > 1);

/* ------------------------------------------------------------------ */
/* The bar across the top                                               */

const progress = await import('../js/progress.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const showing = () => progressHost.classList.contains('is-on');
const width = () => parseFloat(progressHost.firstElementChild.style.width || '0');

progress.start();
check('nothing flashes for a fast request', !showing());

await wait(260);
check('it appears once the request is slow', showing());
check('it has started moving', width() > 0);

// Counted, not timed: a second request must not let the first finish it.
progress.start();
progress.done();
check('one of two finishing leaves it running', showing());

progress.done();
await wait(60);
check('the last one finishes it', width() === 100, String(width()));

await wait(560);
check('and then it goes away', !showing());

// A failure must not leave it hanging across the screen forever.
progress.start();
await wait(260);
check('running again', showing());
progress.reset();
await wait(560);
check('reset clears it', !showing());

// done() with nothing in flight must not throw or flicker.
let strayError = null;
try {
    progress.done();
} catch (e) {
    strayError = e;
}
check('a stray done is harmless', strayError === null && !showing());

/* ------------------------------------------------------------------ */
/* A scripture block                                                    */

const { scriptureBlock } = await import('../js/views/learn.js');

/*
 * Exactly the shape LessonScripture::toApi() returns. The verse text is
 * `passage`; I had been reading `text`, which does not exist, so every
 * reading rendered a reference with an empty paragraph above it.
 */
const verse = scriptureBlock({
    id: 'sc-1',
    passage: 'He heals the brokenhearted and binds up their wounds.',
    reference: 'Psalm 147:3',
    translation: 'World English Bible',
    is_fallback: false,
    reflection: ['Where in your body did you feel that?', 'What would binding up look like today?'],
    prayer: 'Be near to what is still sore.',
    handle_with_care: 'This passage has been used to hurry people past grief.',
    commentary: 'Written to people in exile, not to people who were fine.',
    order_index: 0,
});

const vtext = walk(verse).map((n) => n.textContent).filter(Boolean).join(' | ');

check('the passage text is rendered', vtext.includes('binds up their wounds'));
check('the reference is rendered', vtext.includes('Psalm 147:3'));
check('the translation is credited', vtext.includes('World English Bible'));
check('the reflection questions appear', vtext.includes('Where in your body'));
check('the prayer appears', vtext.includes('Be near to what is still sore'));
check('handle with care appears', vtext.includes('hurry people past grief'));
check('the commentary appears', vtext.includes('people in exile'));

// A bare passage must not leave empty furniture behind it.
const bare = walk(scriptureBlock({ passage: 'Be still.', reference: 'Psalm 46:10', reflection: [] }));

check('a bare verse still shows its text', bare.some((n) => n.textContent === 'Be still.'));
check('no empty prayer block', !bare.some((n) => n.classList && n.classList.contains('verse__part--prayer')));
check('no empty care block', !bare.some((n) => n.classList && n.classList.contains('verse__care')));

/* ------------------------------------------------------------------ */
/* Icons                                                                */

const { icon, ICON_NAMES } = await import('../js/icons.js');

const nav = icon('learn');
check('an outline icon is not solid', !nav.className.includes('icon--solid'));
check('an outline icon has paths', nav.children.length > 0);
check('it sets no fill of its own', nav.children.every((c) => c.attributes.fill === undefined));

/*
 * The completed mark. An outlined ring with a hairline tick inside reads
 * as a disabled control at twenty pixels, so this one is filled and the
 * tick is knocked out of it.
 */
const done = icon('check');
check('the completed mark is solid', done.className.includes('icon--solid'));

const filled = done.children.filter((c) => c.attributes.fill === 'currentColor');
const knocked = done.children.filter((c) => String(c.attributes.stroke || '').includes('--icon-knockout'));

check('it has a filled body', filled.length >= 1);
check('the tick is knocked out of it', knocked.length === 1);
check('the knockout has real weight', knocked.length === 1 && parseFloat(knocked[0].attributes['stroke-width']) >= 2);

const medal = icon('badge');
check('the earned mark is solid too', medal.className.includes('icon--solid'));
check('the medal has a body and a ribbon', medal.children.filter((c) => c.attributes.fill === 'currentColor').length === 2);

check('every name builds something', ICON_NAMES.every((n) => icon(n).children.length > 0));

// An unknown name must not render an empty box into a live screen.
check('an unknown name still draws', icon('no-such-icon').children.length > 0);

/* ------------------------------------------------------------------ */
/* Nothing here                                                         */

const { notFound } = await import('../js/views/notfound.js');

const missing = document.createElement('div');
notFound(missing, { pathname: '/journal/does-not-exist' });

const mparts = walk(missing);
const mtext = mparts.map((n) => n.textContent).filter(Boolean).join(' | ');

check('the 404 screen renders', mparts.length > 1);
check('it says what happened', mtext.includes('not here') || mtext.includes('notFound'));
check('it shows the address that failed', mtext.includes('/journal/does-not-exist'));
check('it offers a way home', mtext.toLowerCase().includes('home'));
check('home is the primary button', mparts.some((n) => n.classList && n.classList.contains('btn--amber')));

// Signed out, it must not offer the journal.
check('no journal link when signed out', !mtext.includes('Journal'));

console.log(failures === 0 ? '\nall good' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
