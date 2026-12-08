# @saolabs/electron

Run a `sao-dist` build as an Electron desktop app — same `.sao` source as the web build.

```js
// main.js
const path = require('node:path');
const { startSaolaApp } = require('@saolabs/electron');

startSaolaApp({ dist: path.join(__dirname, 'dist') });
```

```bash
npm install -D electron electron-builder @saolabs/electron
```

A project with `"type": "module"` in `package.json` (what `saola:add` sets) writes the main script as ESM, or names it `main.cjs`:

```js
// main.js (ESM)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startSaolaApp } from '@saolabs/electron';

startSaolaApp({ dist: path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist') });
```

## What it does

- Serves `dist` from `app://saola` — a real origin your API can allow in CORS (a `file://` page has the origin `null`, which no API should trust).
- Keeps the login tokens in Electron `safeStorage` (the OS keychain holds the key), file `userData/saola-secure.json`.
  The page reaches it only through `window.saolaSecureStorage`, which `@saolabs/client` (`ElectronSafeStorage`) picks up by itself.
- Only keys starting with `saola.` are accepted, and only from the `app://saola` page.
- `contextIsolation` and `sandbox` on, `nodeIntegration` off — these cannot be loosened through options.

## Options

| option | default | |
|---|---|---|
| `dist` | — (required) | directory written by the build |
| `host` | `saola` | page origin is `app://<host>` |
| `entry` | `index.html` | page to open |
| `window` | `{}` | extra `BrowserWindow` options |

## Build requirements

The dist build must use the **hash router** (there is no server to rewrite `/x` to `index.html`), an **absolute `apiUrl`**,
and the API must allow the origin `app://saola` in CORS. Auth is Bearer, as for any `sao-dist` build.
Pack with electron-builder; include `dist/**` and this package in `files`.

## Tests

`npm test` runs the vault and path logic without Electron.

MIT
