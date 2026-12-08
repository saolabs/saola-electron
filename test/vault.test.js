'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createVault } = require('../lib/vault');
const { resolveRequestPath } = require('../lib/serve');

// "Encryption" that is visibly not plaintext, enough to prove the vault never stores the value as given.
const fake = (available = true) => ({
    isEncryptionAvailable: () => available,
    encryptString: s => Buffer.from(s.split('').reverse().join('')),
    decryptString: b => b.toString().split('').reverse().join(''),
});
const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'saola-vault-')), 'v.json');

test('writes, reads and deletes, and never stores the value in the clear', () => {
    const file = tmp();
    const vault = createVault({ file, safeStorage: fake() });
    assert.strictEqual(vault.get('saola.auth'), null);
    vault.set('saola.auth', '{"a":"tok-123"}');
    assert.strictEqual(vault.get('saola.auth'), '{"a":"tok-123"}');
    assert.ok(!fs.readFileSync(file, 'utf8').includes('tok-123'));
    assert.strictEqual(createVault({ file, safeStorage: fake() }).get('saola.auth'), '{"a":"tok-123"}'); // next launch
    vault.delete('saola.auth');
    assert.strictEqual(vault.get('saola.auth'), null);
});

test('only saola.* keys of sane length are accepted', () => {
    const vault = createVault({ file: tmp(), safeStorage: fake() });
    for (const key of ['other.key', '', undefined, `saola.${'x'.repeat(70)}`]) {
        assert.throws(() => vault.get(key), /invalid key/);
        assert.throws(() => vault.set(key, 'v'), /invalid key/);
        assert.throws(() => vault.delete(key), /invalid key/);
    }
});

test('set fails when the OS cannot encrypt', () => {
    assert.throws(() => createVault({ file: tmp(), safeStorage: fake(false) }).set('saola.auth', 'v'), /encryption unavailable/);
});

test('request paths stay inside dist', () => {
    const dist = path.resolve('/srv/dist');
    assert.strictEqual(resolveRequestPath(dist, '/'), path.join(dist, 'index.html'));
    assert.strictEqual(resolveRequestPath(dist, '/assets/a.js'), path.join(dist, 'assets/a.js'));
    // `..` cannot climb above the root of the request path, so it lands inside dist, never outside.
    for (const evil of ['/../secret', '/%2e%2e/secret', '/a/../../../etc/passwd']) {
        assert.ok(resolveRequestPath(dist, evil).startsWith(dist + path.sep), evil);
    }
    assert.strictEqual(resolveRequestPath(dist, '/%zz'), null);
});
