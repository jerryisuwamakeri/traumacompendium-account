/**
 * Nothing here.
 *
 * It used to redirect quietly to the dashboard, which is worse than it
 * sounds: somebody who followed a stale link, or typed a hash wrong, was
 * moved somewhere else with no word about why, and reasonably concluded
 * the thing they wanted had been deleted.
 */

import { session } from '../store.js';
import { t } from '../i18n.js';
import { go } from '../router.js';
import { icon } from '../icons.js';
import { h, clear, page, pageHead } from '../ui.js';

export function notFound(host, { pathname } = {}) {
    const signedIn = session.signedIn();

    clear(host).appendChild(page(
        pageHead(t('web.notFoundTitle'), t('web.notFoundBody')),

        pathname
            ? h('p.quiet.broken', {}, h('code', { text: pathname }))
            : null,

        h('div.actions', {},
            h('button.btn.btn--amber', {
                type: 'button',
                onclick: () => go(signedIn ? '/learn' : '/'),
            }, icon('arrow'), h('span', { text: t('lesson.goHome') })),

            signedIn
                ? h('button.btn.btn--quiet', {
                    type: 'button',
                    text: t('tab.journal'),
                    onclick: () => go('/journal'),
                })
                : null),

        signedIn
            ? h('p.quiet', { text: t('web.notFoundHint') })
            : null));
}
