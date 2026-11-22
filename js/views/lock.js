/**
 * The lock screen, and setting the PIN that raises it.
 */

import { api } from '../api.js';
import { session } from '../store.js';
import { t } from '../i18n.js';
import { go } from '../router.js';
import * as vault from '../lock.js';
import { h, clear, toast, field, confirmDialog , brandLockup } from '../ui.js';

function shell(title, lede, ...body) {
    return h('div.gate', {}, h('div.gate__card', {},
        brandLockup(),
        h('h1', { text: title }),
        lede ? h('p.gate__lede', { text: lede }) : null,
        ...body));
}

function pinField(label, hint) {
    return field('pin', label, {
        type: 'password',
        inputmode: 'numeric',
        autocomplete: 'off',
        maxlength: 12,
        required: true,
        hint,
    });
}

/* ------------------------------------------------------------------ */

/** Shown instead of everything else while the vault is shut. */
export function locked(host, { onOpen }) {
    const pin = pinField(t('lock.title'));
    const button = h('button.btn.btn--amber.btn--full', { type: 'submit', text: t('lock.title') });

    const countdown = h('p.field__error', { hidden: true });

    let ticking = null;

    const showWait = (seconds) => {
        clearInterval(ticking);

        const tick = () => {
            const left = vault.waitingFor();

            if (left <= 0) {
                clearInterval(ticking);
                countdown.hidden = true;
                button.disabled = false;
                return;
            }

            countdown.hidden = false;
            countdown.textContent = `${t('lock.tooManyTries')} ${t('lock.waitSeconds', { wait: `${left}s` })}`;
            button.disabled = true;
        };

        tick();
        ticking = setInterval(tick, 1000);
    };

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.disabled = true;
            pin.setError('');

            try {
                const refresh = await vault.unlock(pin.input.value);

                session.adoptRefresh(refresh);

                // The token out of the vault is spent immediately for a
                // fresh pair, which both proves the session is still alive
                // and re-seals the vault with the rotated token.
                const body = await api.post('/auth/refresh', { refresh_token: refresh }, { auth: false });
                session.setTokens(body);

                clearInterval(ticking);
                onOpen();
            } catch (err) {
                button.disabled = false;

                if (err && err.reason === 'waiting') {
                    showWait(err.seconds);
                    return;
                }

                if (err && err.reason === 'wrong') {
                    pin.setError(t('lock.noMatch'));
                    pin.input.value = '';
                    pin.input.focus();
                    return;
                }

                // A vault that opens onto a session the server has retired
                // is not a wrong PIN, and saying "that did not match" would
                // send somebody hunting for a typo that is not there.
                vault.removePin();
                session.clear();
                toast(t('web.signedOut'), 'bad');
                go('/', { replace: true });
            }
        },
    }, pin, countdown, button);

    clear(host).appendChild(shell(
        t('lock.welcomeBack'),
        t('profile.asksForPinOnReturn'),
        form,
        h('div.gate__foot', {},
            h('button.linkish', {
                type: 'button',
                text: t('profile.signOut'),
                onclick: async () => {
                    const ok = await confirmDialog({
                        title: t('profile.signOutOfThis'),
                        body: t('profile.yourLessonsJournalAnd'),
                        confirmLabel: t('profile.signOut'),
                        tone: 'amber',
                    });

                    if (!ok) return;

                    session.clear();
                    go('/', { replace: true });
                },
            }))));

    if (vault.waitingFor() > 0) showWait(vault.waitingFor());
    pin.input.focus();
}

/* ------------------------------------------------------------------ */

/** The PIN card on the profile screen. */
export function pinCard() {
    const card = h('section.card', {}, h('h2', { text: t('profile.pinAndUnlocking') }));

    const draw = () => {
        clear(card).appendChild(h('h2', { text: t('profile.pinAndUnlocking') }));

        if (!vault.available()) {
            card.appendChild(h('p.quiet', { text: t('web.lockNeedsHttps') }));
            return;
        }

        if (vault.hasPin()) {
            card.appendChild(h('p', { text: t('web.pinOnBody') }));
            card.appendChild(h('p.quiet', { text: t('profile.thePinNeverLeaves') }));

            card.appendChild(h('div.actions', {},
                h('button.btn.btn--quiet', {
                    type: 'button',
                    text: t('profile.lockNow'),
                    onclick: () => {
                        session.lockNow();
                        window.location.reload();
                    },
                }),
                h('button.btn.btn--danger', {
                    type: 'button',
                    text: t('profile.removeThePin'),
                    onclick: async () => {
                        const ok = await confirmDialog({
                            title: t('profile.removeThePin2'),
                            body: t('web.removePinBody'),
                            confirmLabel: t('profile.removeIt'),
                        });

                        if (!ok) return;

                        const refresh = session.get('refresh_token');
                        vault.removePin();

                        // Put the token back somewhere readable, or removing
                        // the PIN would quietly sign them out on reload.
                        if (refresh) {
                            session.remember(true);
                            session.setTokens({
                                access_token: session.get('access_token'),
                                refresh_token: refresh,
                            });
                        }

                        toast(t('pin.pinIsGone'));
                        draw();
                    },
                })));

            return;
        }

        const pin = pinField(t('pin.choosePin'), t('pin.digitsRequired', { length: vault.MIN_PIN }));
        const again = field('pin2', t('pin.enterItAgain'), {
            type: 'password',
            inputmode: 'numeric',
            maxlength: 12,
            required: true,
        });

        const save = h('button.btn.btn--amber', { type: 'submit', text: t('pin.setAPin') });

        card.appendChild(h('p', { text: t('web.pinOffBody') }));

        card.appendChild(h('form', {
            novalidate: true,
            onsubmit: async (e) => {
                e.preventDefault();
                pin.setError('');
                again.setError('');

                const value = pin.input.value.trim();

                if (!/^\d+$/.test(value) || value.length < vault.MIN_PIN) {
                    pin.setError(t('pin.digitsRequired', { length: vault.MIN_PIN }));
                    return;
                }

                if (value !== again.input.value.trim()) {
                    again.setError(t('auth.passwordsNoMatch'));
                    return;
                }

                const refresh = session.get('refresh_token');

                if (!refresh) {
                    toast(t('pin.couldNotSave'), 'bad');
                    return;
                }

                save.disabled = true;

                try {
                    await vault.setPin(value, refresh);

                    // Nothing readable is left behind: the plain copies go
                    // and the vault is the only place the token now lives.
                    session.remember(false);
                    session.setTokens({
                        access_token: session.get('access_token'),
                        refresh_token: refresh,
                    });

                    toast(t('web.pinSet'));
                    draw();
                } catch (err) {
                    pin.setError(err && err.reason === 'tooShort'
                        ? t('pin.digitsRequired', { length: vault.MIN_PIN })
                        : t('pin.couldNotSave'));
                    save.disabled = false;
                }
            },
        }, pin, again, h('div.actions', {}, save)));

        card.appendChild(h('p.quiet', { text: t('profile.ifThePinIs') + ' ' + t('web.pinSlows') }));
    };

    draw();
    return card;
}
