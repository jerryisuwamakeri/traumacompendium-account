/**
 * Lesson content, drawn safely.
 *
 * The API stores lesson bodies as HTML written in the back office, and the
 * older Go backend served markdown. Both still turn up, so both are handled.
 *
 * The HTML is never assigned to innerHTML. It is parsed into an inert
 * document and rebuilt node by node against an allow-list, so a tag or an
 * attribute nobody planned for cannot execute. Staff-authored is not the
 * same as trusted: an account in the back office is one compromise away
 * from being a script tag on every reader's screen.
 */

const BLOCK = new Set(['H2', 'H3', 'P', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION']);
const INLINE = new Set(['STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE', 'BR', 'SPAN', 'A', 'CODE']);
const ALLOWED = new Set([...BLOCK, ...INLINE]);

export function looksLikeHtml(content) {
    return /<\/?(p|h2|h3|ul|ol|li|blockquote|strong|em|br)\b/i.test(String(content || ''));
}

function safeHref(value) {
    const href = String(value || '').trim();

    // Anything that is not plainly an http(s) or mail link is dropped, which
    // takes javascript:, data: and every creative spelling of them with it.
    if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return href;

    return null;
}

function clone(node, into, doc) {
    for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
            into.appendChild(doc.createTextNode(child.nodeValue));
            continue;
        }

        if (child.nodeType !== Node.ELEMENT_NODE) continue;

        const tag = child.tagName.toUpperCase();

        if (!ALLOWED.has(tag)) {
            // Unknown wrapper: keep what is inside it, lose the wrapper.
            // Losing a div should not lose a paragraph of the curriculum.
            clone(child, into, doc);
            continue;
        }

        const el = doc.createElement(tag.toLowerCase());

        if (tag === 'A') {
            const href = safeHref(child.getAttribute('href'));

            if (!href) {
                clone(child, into, doc);
                continue;
            }

            el.setAttribute('href', href);
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer nofollow');
        }

        // Every other attribute is dropped: no style, no class, no onclick,
        // no id that could collide with the page's own.
        clone(child, el, doc);
        into.appendChild(el);
    }
}

function renderHtml(content) {
    const frag = document.createDocumentFragment();

    // parseFromString builds an inert document: nothing in it runs, no
    // image is fetched, no script is evaluated.
    const doc = new DOMParser().parseFromString(String(content), 'text/html');
    clone(doc.body, frag, document);

    return frag;
}

function inlineMarkdown(line, into) {
    // **bold**, *italic*, _italic_. Deliberately small: the curriculum uses
    // emphasis and nothing else, and every pattern added here is another
    // way for a stray asterisk to eat a sentence.
    const parts = String(line).split(/(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g);

    for (const part of parts) {
        if (!part) continue;

        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            const el = document.createElement('strong');
            el.textContent = part.slice(2, -2);
            into.appendChild(el);
        } else if (
            (part.startsWith('*') && part.endsWith('*') && part.length > 2) ||
            (part.startsWith('_') && part.endsWith('_') && part.length > 2)
        ) {
            const el = document.createElement('em');
            el.textContent = part.slice(1, -1);
            into.appendChild(el);
        } else {
            into.appendChild(document.createTextNode(part));
        }
    }
}

function renderMarkdown(content) {
    const frag = document.createDocumentFragment();
    let list = null;

    for (const raw of String(content).split(/\r?\n/)) {
        const line = raw.trim();

        if (line === '') {
            list = null;
            continue;
        }

        const bullet = line.match(/^[-*]\s+(.*)$/);
        const numbered = line.match(/^\d+[.)]\s+(.*)$/);

        if (bullet || numbered) {
            const wanted = bullet ? 'UL' : 'OL';

            if (!list || list.tagName !== wanted) {
                list = document.createElement(bullet ? 'ul' : 'ol');
                frag.appendChild(list);
            }

            const li = document.createElement('li');
            inlineMarkdown((bullet || numbered)[1], li);
            list.appendChild(li);
            continue;
        }

        list = null;

        const heading = line.match(/^(#{2,3})\s+(.*)$/);

        if (heading) {
            const el = document.createElement(heading[1].length === 2 ? 'h2' : 'h3');
            inlineMarkdown(heading[2], el);
            frag.appendChild(el);
            continue;
        }

        if (line.startsWith('> ')) {
            const el = document.createElement('blockquote');
            inlineMarkdown(line.slice(2), el);
            frag.appendChild(el);
            continue;
        }

        const p = document.createElement('p');
        inlineMarkdown(line, p);
        frag.appendChild(p);
    }

    return frag;
}

/** Replaces everything in `host` with the drawn content. */
export function renderRich(host, content) {
    host.textContent = '';
    host.appendChild(looksLikeHtml(content) ? renderHtml(content) : renderMarkdown(content));
    return host;
}
