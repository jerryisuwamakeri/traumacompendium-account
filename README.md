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

## What it does not do, and why

- **No audio narration.** The API serves a manifest and per-lesson audio;
  playing it well in a browser is its own piece of work and it is not here.
- **No offline use.** The phone keeps lessons and queues what you write. A
  service worker could do the same, and does not yet.
- **No PIN lock.** The app's PIN lives in the device keychain. A browser has
  nothing equivalent, and a PIN kept in `localStorage` would be a lock with
  the key taped to it. Sessions end when the tab closes unless the reader
  ticks "stay signed in", which is the browser's honest version of the same
  protection.

## Sessions

Tokens live in `sessionStorage` by default, so **closing the tab signs you
out**. This is a site people open on shared and borrowed computers, and an
account left behind in one is the thing the whole product is trying to
avoid. "Stay signed in" moves them to `localStorage`, and the checkbox says
what that means.

## Checks

Run these after touching anything. All three must pass.

```
python tools/check-keys.py      # every t('key') exists in all 8 catalogues
python tools/check-imports.py   # every named import is really exported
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
