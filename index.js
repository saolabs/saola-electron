'use strict';
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createVault } = require('./lib/vault');
const { resolveRequestPath } = require('./lib/serve');

/**
 * Run a sao-dist build as an Electron app. Call it at the top of the main script, before the app is ready.
 *
 *   const { startSaolaApp } = require('@saolabs/electron');
 *   startSaolaApp({ dist: path.join(__dirname, 'dist') });
 *
 * - `dist` (required): the directory the build wrote.
 * - `host` (default `saola`): the page is served from `app://<host>`, a real origin the API can allow in CORS.
 * - `entry` (default `index.html`): the page to open.
 * - `window`: extra BrowserWindow options. `contextIsolation`, `sandbox` and `nodeIntegration` are fixed and cannot be loosened.
 * Resolves to the BrowserWindow once it exists.
 */
function startSaolaApp(options = {}) {
    const { app, BrowserWindow, ipcMain, net, protocol, safeStorage } = require('electron');
    if (!options.dist) throw new TypeError('startSaolaApp: `dist` is required');
    const dist = path.resolve(options.dist);
    const host = options.host || 'saola';
    const entry = options.entry || 'index.html';
    const origin = `app://${host}`;

    protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

    return app.whenReady().then(() => {
        const vault = createVault({ file: path.join(app.getPath('userData'), 'saola-secure.json'), safeStorage });
        // URL.origin is "null" for a custom scheme, so compare the parts: only our own page may use the vault.
        const guarded = fn => (event, ...args) => {
            const from = new URL(event.senderFrame.url);
            if (from.protocol !== 'app:' || from.host !== host) throw new Error('forbidden');
            return fn(...args);
        };
        ipcMain.handle('saola:secure-get', guarded(key => vault.get(key)));
        ipcMain.handle('saola:secure-set', guarded((key, value) => vault.set(key, value)));
        ipcMain.handle('saola:secure-delete', guarded(key => vault.delete(key)));

        protocol.handle('app', request => {
            const file = resolveRequestPath(dist, new URL(request.url).pathname, entry);
            return file ? net.fetch(pathToFileURL(file).toString()) : new Response('', { status: 403 });
        });

        const window = new BrowserWindow({
            width: 1100,
            height: 760,
            ...options.window,
            webPreferences: {
                ...options.window?.webPreferences,
                preload: path.join(__dirname, 'preload.js'),
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
            },
        });
        app.on('window-all-closed', () => app.quit());
        return window.loadURL(`${origin}/${entry}`).then(() => window);
    });
}

module.exports = { startSaolaApp, createVault, resolveRequestPath };
