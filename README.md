# account.traumacompendium.org

The app, in a browser. Static files only: no PHP, no database, no build
step. It talks to `api.traumacompendium.org` from the reader's own browser
using the same endpoints the Android app uses.

## Deploying

cPanel → **Domains → Create A New Domain**, `account.traumacompendium.org`.
cPanel makes a folder for it, usually `~/account.traumacompendium.org` or
`~/public_html/account`. Note which.

Upload `account-site.zip` into **that folder** and Extract. That is the whole
deploy. There is nothing to configure, no `.env`, and no PHP version to set:
nothing here runs on the server.

Check afterwards:

| URL | Expect |
| --- | --- |
| `account.traumacompendium.org` | the sign-in screen |
| `.../css/app.css` | the stylesheet, 200 |
| `.../i18n/en.json` | the catalogue, 200 |
| `.../.htaccess` | **403** |

## What it does

- Sign in, sign up, the emailed code, forgotten passwords
- The six levels, their lessons, the reader, and the questions
- Journal: read, write, edit, delete, search, export as JSON or CSV
- Mood: a check-in, the last thirty days, the words people reach for
- Profile: name, picture, language, certificates
- Deleting the account, with the password, from the account itself
- **Leave quickly**: the button, or Escape twice. It replaces the page so the
  back button does not return, and empties both stores on the way out.

All eight languages. The catalogues are the app's own files, copied, so a
sentence reads the same on the phone and here.

## What it does not do

Nothing on the phone is missing from here except the queue that holds what
you wrote while offline and sends it when a signal returns. Writing still
needs a connection; reading does not.

## Sessions, and the PIN

Three states, and the third is the one worth having.

| | Where the refresh token lives | Closing the tab |
| --- | --- | --- |
| Default | `sessionStorage` | signs you out |
| "Stay signed in" | `localStorage`, readable | keeps you in |
| **PIN set** | **sealed in `localStorage`, unreadable** | **keeps you in, locked** |

With a PIN, the token is encrypted with AES-GCM under a key derived from
the PIN by PBKDF2-HMAC-SHA256 at 600,000 iterations. **The PIN itself is
never stored.** A wrong PIN does not fail a comparison, it fails to
decrypt, so there is nothing on disk to tamper with to skip the check. The
access token is held in memory only, and fifteen idle minutes drops it and
shuts the vault.

`node tools/test-lock.mjs` proves the parts that must not be wrong,
including that the token is not on disk in the clear and the PIN is not on
disk at all.

### What that is honestly worth

A six digit PIN is a million possibilities. One derivation costs about
0.4 s on a laptop, so a single core grinding the stolen vault offline gets
through the whole space in about five days, and a GPU farm in far less.
Key stretching buys time, not safety, against somebody determined.

What makes it hold is the API, not the arithmetic. **Refresh tokens rotate
and can be spent exactly once.** The moment the real reader unlocks, every
older refresh token dies, so a copied vault is worthless from that point
whether or not it is ever cracked. The exposure is the gap between the
theft and the owner's next sign-in.

Against what it is actually for, somebody picking up a shared machine in a
library or a clinic and clicking around, it is complete.

## Offline

`sw.js` caches the app and the curriculum. A lesson opened once stays
readable with no signal.

It caches nothing else, and the list of what it may cache is an allow-list
rather than a block-list, so an endpoint added later is uncached until
somebody decides otherwise. **Journal entries, mood check-ins and the
account are never written to disk**: the Cache API persists, and a cached
journal response on a shared machine outlives the session it belonged to.
Lessons are the same for everybody and identify nobody; somebody's writing
is neither. Signing out and leaving quickly both tell the worker to forget
the curriculum too, so the next person meets an app that knows nothing.

## Narration

Lesson audio plays where it exists. The files are on public object storage,
so the audio element reaches them directly; it is the one thing here that
needs no token.

## Seeing it without a server

```
python tools/make-preview.py
```

Writes every screen as flat HTML to
`Downloads/traumacompendium-preview/account/`. Open `index.html` and all
thirteen are there side by side, against the real stylesheet. Static, with
representative content: it shows what the CSS does, not what the app does.

To use the real thing locally you need a server, because ES modules will
not load over `file://`:

```
php -S 127.0.0.1:8080
```

Then open `http://127.0.0.1:8080` and sign in against the live API.

## Checks

Run these after touching anything. All three must pass.

```
python tools/check-keys.py      # every t('key') exists in all 8 catalogues
python tools/check-imports.py   # every named import is really exported
python tools/check-classes.py   # every class emitted has a rule behind it
node tools/test-lock.mjs        # the PIN vault, against real WebCrypto
node tools/test-ui.mjs          # h(), field(), and a screen rendered
node --input-type=module --check < js/app.js   # and each other module
```

`tools/add-web-keys.py` adds the browser client's own strings to all eight
catalogues. Most strings are the app's; only what had no equivalent is new,
and those are prefixed `web.`.

## Two things on the API side this depends on

Both are committed in the API repository and must be deployed with it:

1. `config/cors.php` — `max_age` of 600, so a PATCH or DELETE does not pay
   for a preflight round trip every time.
2. `SecurityHeaders` sends `Cross-Origin-Resource-Policy: cross-origin` for
   all of `api/*`, not just certificate verification. Without it the avatar
   cannot load, because CORP is enforced for the kind of request an image
   makes.

## Security notes

- Lesson bodies are HTML written in the back office. They are **never**
  assigned to `innerHTML`. `js/richtext.js` parses them into an inert
  document and rebuilds them against an allow-list, dropping every attribute
  and anything that is not a known tag.
- The Content-Security-Policy in `.htaccess` has no `unsafe-inline`
  anywhere. There is not one inline script or style in the app; the progress
  bars set their width through the CSSOM so it can stay that way.
- Screens are hashes, so the path after `#` is never sent to the server and
  is in no access log.
