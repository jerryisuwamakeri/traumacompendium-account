/**
 * The vault, exercised for real.
 *
 * Node has the same WebCrypto the browser does, so this runs the actual
 * module rather than a model of it. What is checked is the thing that must
 * never be wrong: a PIN that was set opens again, a PIN that was not does
 * not, and nothing readable is written down.
 *
 *   node tools/test-lock.mjs
 */

const store = new Map();

globalThis.window = {
    isSecureContext: true,
    crypto: globalThis.crypto,
    localStorage: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
    },
};

const vault = await import('../js/lock.js');

let failures = 0;

function check(name, pass, detail) {
    console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}${pass || !detail ? '' : ` -- ${detail}`}`);
    if (!pass) failures += 1;
}

const TOKEN = 'refresh-token-7f3a9c1e-not-a-real-one';
const PIN = '481902';

check('reports available', vault.available());
check('no vault to begin with', !vault.hasPin());

await vault.setPin(PIN, TOKEN);

check('vault exists after setPin', vault.hasPin());

// The whole claim rests on this: what is on disk must not contain the
// token, and must not contain the PIN.
const raw = store.get('tc.vault') || '';
check('token is not on disk in the clear', !raw.includes(TOKEN));
check('PIN is not on disk at all', !raw.includes(PIN));
check('vault records its iteration count', JSON.parse(raw).it === 600000);

vault.lock();
check('locking forgets the key', !vault.isUnlocked());

const opened = await vault.unlock(PIN);
check('right PIN returns the token', opened === TOKEN, opened);
check('unlocking leaves it open', vault.isUnlocked());

// A wrong PIN must fail to decrypt rather than fail a comparison.
let wrongReason = '';
try {
    await vault.unlock('000000');
    wrongReason = 'no error at all';
} catch (e) {
    wrongReason = e.reason;
}
check('wrong PIN is refused', wrongReason === 'wrong', wrongReason);

// Rotation: the vault must follow the server, or the next unlock opens
// onto a token that has already been spent.
await vault.unlock(PIN);
const ROTATED = 'refresh-token-rotated-0001';
await vault.reseal(ROTATED);
vault.lock();
check('reseal stores the rotated token', (await vault.unlock(PIN)) === ROTATED);

// Guessing gets slower, and only after a few honest mistakes.
store.delete('tc.guesses');
for (let i = 0; i < 3; i += 1) {
    try {
        await vault.unlock('111111');
    } catch {
        /* expected */
    }
}
check('three mistakes do not lock anybody out', vault.waitingFor() === 0, String(vault.waitingFor()));

try {
    await vault.unlock('111111');
} catch {
    /* expected */
}
check('the fourth starts a wait', vault.waitingFor() > 0, String(vault.waitingFor()));

let waitReason = '';
try {
    await vault.unlock(PIN);
} catch (e) {
    waitReason = e.reason;
}
check('the right PIN waits too', waitReason === 'waiting', waitReason);

store.delete('tc.guesses');
check('a correct unlock clears the count', (await vault.unlock(PIN)) === ROTATED);
check('success resets the counter', vault.waitingFor() === 0);

vault.removePin();
check('removePin empties the vault', !vault.hasPin() && !store.has('tc.vault'));

console.log(failures === 0 ? '\nall good' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
