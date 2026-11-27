/**
 * Getting in.
 *
 * Sign in, sign up, the emailed code, and forgetting a password. One file
 * because they are one flow: every screen here leads to another screen here
 * and nowhere else until there is a session.
 */

import { api, ApiError } from '../api.js';
import { session } from '../store.js';
import { t, LANGUAGES, setLocale, locale } from '../i18n.js';
import { go } from '../router.js';
import { h, clear, toast, field, applyFieldErrors , brandLockup } from '../ui.js';

function shell(title, lede, ...body) {
    return h('div.gate', {},
        h('div.gate__card', {},
            brandLockup(),
            h('h1', { text: title }),
            lede ? h('p.gate__lede', { text: lede }) : null,
            ...body));
}

function submitButton(label) {
    const btn = h('button.btn.btn--amber.btn--full', { type: 'submit', text: label });

    btn.busy = (on, busyLabel) => {
        btn.disabled = on;
        btn.textContent = on ? busyLabel || t('web.working') : label;
    };

    return btn;
}

function link(label, to) {
    return h('button.linkish', {
        type: 'button',
        onclick: () => go(to),
        text: label,
    });
}

/* ------------------------------------------------------------------ */

export function signIn(host) {
    const identifier = field('identifier', t('auth.emailOrPhone'), {
        type: 'text',
        autocomplete: 'username',
        required: true,
    });

    const password = field('password', t('auth.password'), {
        type: 'password',
        autocomplete: 'current-password',
        required: true,
    });

    const remember = h('input', { type: 'checkbox', id: 'remember' });

    const button = submitButton(t('auth.signIn'));

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.busy(true, t('web.signingIn'));

            try {
                const body = await api.post('/auth/login', {
                    identifier: identifier.input.value.trim(),
                    password: password.input.value,
                }, { auth: false });

                // Decided before the tokens are written, so they land in the
                // store the reader actually chose.
                session.remember(remember.checked);
                session.setTokens(body.tokens);
                session.setUser(body.user);

                go('/learn', { replace: true });
            } catch (err) {
                if (err instanceof ApiError && !applyFieldErrors([identifier, password], err)) {
                    toast(err.message, 'bad');
                }
            } finally {
                button.busy(false);
            }
        },
    },
        identifier,
        password,
        h('label.check', {},
            remember,
            h('span', {},
                h('strong', { text: t('profile.staySignedIn') }),
                h('small', { text: t('profile.theChoiceStaysOn') }))),
        button);

    clear(host).appendChild(shell(
        t('learn.welcomeBack'),
        t('auth.aPrivateUnhurriedPlace'),
        form,
        h('div.gate__foot', {},
            link(t('auth.forgotYourPassword'), '/forgot'),
            link(t('auth.createAccount'), '/register')),
        // Before the sign-in form, not after it: somebody in danger has
        // no password to remember and should not have to read past one.
        h('p.gate__urgent', {},
            h('span', { text: `${t('onboarding.ifYouAreIn')} ` }),
            h('a', { href: 'tel:911', text: t('profile.call911') })),
        languagePicker()));
}

/* ------------------------------------------------------------------ */

export function register(host) {
    const name = field('full_name', t('auth.whatShouldWeGently'), { autocomplete: 'name', required: true });
    const email = field('email', t('web.email'), { type: 'email', autocomplete: 'email', required: true });

    const phone = field('phone', t('web.phone'), {
        type: 'tel',
        autocomplete: 'tel',
        required: true,
        placeholder: '+234...',
        hint: t('web.phoneHint'),
    });

    const password = field('password', t('auth.password'), {
        type: 'password',
        autocomplete: 'new-password',
        required: true,
        hint: t('auth.atLeast8Characters'),
    });

    const button = submitButton(t('auth.createAccount'));

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.busy(true, t('web.working'));

            try {
                const user = await api.post('/auth/register', {
                    full_name: name.input.value.trim(),
                    email: email.input.value.trim().toLowerCase(),
                    phone: phone.input.value.replace(/[^\d+]/g, ''),
                    password: password.input.value,
                }, { auth: false });

                // The code goes to their email. The id is what the verify
                // endpoint wants, and it is not secret on its own.
                sessionStorage.setItem('tc.pending', JSON.stringify({
                    id: user.id,
                    email: user.email,
                    demo: user.demo_otp || '',
                }));

                go('/verify');
            } catch (err) {
                if (err instanceof ApiError && !applyFieldErrors([name, email, phone, password], err)) {
                    toast(err.message, 'bad');
                }
            } finally {
                button.busy(false);
            }
        },
    }, name, email, phone, password, button);

    clear(host).appendChild(shell(
        t('auth.createAccount'),
        t('auth.aConfidentialHavenTo'),
        form,
        h('div.gate__foot', {}, link(t('auth.iAlreadyHaveAn'), '/'))));
}

/* ------------------------------------------------------------------ */

export function verify(host) {
    let pending = null;

    try {
        pending = JSON.parse(sessionStorage.getItem('tc.pending') || 'null');
    } catch {
        pending = null;
    }

    if (!pending) {
        go('/', { replace: true });
        return;
    }

    const code = field('code', t('web.code'), {
        inputmode: 'numeric',
        maxlength: 6,
        autocomplete: 'one-time-code',
        required: true,
    });

    const button = submitButton(t('auth.verifyCode'));

    const resend = h('button.linkish', {
        type: 'button',
        text: t('auth.sendMeANewCode'),
        onclick: async () => {
            resend.disabled = true;

            try {
                await api.post('/auth/resend-otp', {
                    user_id: pending.id,
                    purpose: 'email_verification',
                }, { auth: false });

                toast(t('auth.newCodeOnItsWay'));
            } catch (err) {
                toast(err.message, 'bad');
            } finally {
                setTimeout(() => {
                    resend.disabled = false;
                }, 20000);
            }
        },
    });

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.busy(true, t('web.working'));

            try {
                await api.post('/auth/verify-email', {
                    user_id: pending.id,
                    code: code.input.value.trim(),
                }, { auth: false });

                sessionStorage.removeItem('tc.pending');
                toast(t('auth.emailConfirmedSignIn'));
                go('/', { replace: true });
            } catch (err) {
                code.setError(err.message);
            } finally {
                button.busy(false);
            }
        },
    }, code, button);

    clear(host).appendChild(shell(
        t('auth.checkYourInbox'),
        t('auth.codeSentTo', { destination: pending.email }),
        form,
        pending.demo ? h('p.gate__demo', { text: `Test code: ${pending.demo}` }) : null,
        h('div.gate__foot', {}, resend, link(t('auth.backToSignIn'), '/'))));
}

/* ------------------------------------------------------------------ */

export function forgot(host) {
    const email = field('email', t('web.email'), { type: 'email', autocomplete: 'email', required: true });
    const button = submitButton(t('auth.sendResetCode'));

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.busy(true, t('web.working'));

            try {
                await api.post('/auth/forgot-password', {
                    email: email.input.value.trim().toLowerCase(),
                }, { auth: false });

                sessionStorage.setItem('tc.reset', email.input.value.trim().toLowerCase());

                // The API answers the same way whether or not the address is
                // on an account, so this screen does too. Saying "no such
                // account" would turn the form into a way of asking whether
                // somebody is a survivor.
                toast(t('auth.forYourSafetyWe'));
                go('/reset');
            } catch (err) {
                toast(err.message, 'bad');
            } finally {
                button.busy(false);
            }
        },
    }, email, button);

    clear(host).appendChild(shell(
        t('auth.forgotYourPassword'),
        t('auth.enterTheEmailOn'),
        form,
        h('div.gate__foot', {}, link(t('auth.backToSignIn'), '/'))));
}

export function reset(host) {
    const saved = sessionStorage.getItem('tc.reset') || '';

    const email = field('email', t('web.email'), { type: 'email', value: saved, required: true });
    const code = field('code', t('web.code'), { inputmode: 'numeric', maxlength: 6, required: true });
    const password = field('new_password', t('auth.newPassword'), {
        type: 'password',
        autocomplete: 'new-password',
        required: true,
        hint: t('auth.atLeast8Characters'),
    });

    const button = submitButton(t('auth.resetYourPassword'));

    const form = h('form', {
        novalidate: true,
        onsubmit: async (e) => {
            e.preventDefault();
            button.busy(true, t('web.working'));

            try {
                await api.post('/auth/reset-password', {
                    email: email.input.value.trim().toLowerCase(),
                    code: code.input.value.trim(),
                    new_password: password.input.value,
                }, { auth: false });

                sessionStorage.removeItem('tc.reset');
                toast(t('auth.yourPasswordIsSet'));
                go('/', { replace: true });
            } catch (err) {
                if (err instanceof ApiError && !applyFieldErrors([email, code, password], err)) {
                    toast(err.message, 'bad');
                }
            } finally {
                button.busy(false);
            }
        },
    }, email, code, password, button);

    clear(host).appendChild(shell(
        t('auth.resetYourPassword'),
        t('auth.enterTheCodeWe'),
        form,
        h('div.gate__foot', {}, link(t('auth.backToSignIn'), '/'))));
}

/* ------------------------------------------------------------------ */

/**
 * The eight languages, in their own words.
 *
 * On the sign-in screen rather than buried in settings: somebody who cannot
 * read the sign-in screen cannot reach the setting that would fix it.
 */
export function languagePicker() {
    const select = h('select', {
        'aria-label': t('language.title'),
        onchange: async () => {
            await setLocale(select.value);
            window.location.reload();
        },
    }, ...LANGUAGES.map((l) => h('option', {
        value: l.code,
        selected: l.code === locale(),
        text: l.native,
    })));

    return h('div.gate__lang', {}, select);
}
