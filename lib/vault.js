'use strict';
const fs = require('node:fs');

const PREFIX = 'saola.';
const MAX_KEY = 64;

/**
 * Login tokens at rest: one JSON file whose values are encrypted by Electron's `safeStorage` (the operating system's
 * keychain holds the key). Only keys that start with `saola.` are accepted, so the page cannot read or write anything else.
 * `safeStorage` is injected so the logic runs (and is tested) without Electron.
 */
function createVault({ file, safeStorage }) {
    const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
    const write = data => fs.writeFileSync(file, JSON.stringify(data), { mode: 0o600 });
    const check = key => {
        if (typeof key !== 'string' || !key.startsWith(PREFIX) || key.length > MAX_KEY) throw new Error('invalid key');
    };
    return {
        get(key) {
            check(key);
            const stored = read()[key];
            return stored ? safeStorage.decryptString(Buffer.from(stored, 'base64')) : null;
        },
        set(key, value) {
            check(key);
            if (!safeStorage.isEncryptionAvailable()) throw new Error('encryption unavailable');
            write({ ...read(), [key]: safeStorage.encryptString(String(value)).toString('base64') });
        },
        delete(key) {
            check(key);
            const { [key]: _gone, ...rest } = read();
            write(rest);
        },
    };
}

module.exports = { createVault };
