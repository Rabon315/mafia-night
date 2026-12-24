'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { resolveRequest } = require('../resolve');

const root = path.resolve('/tmp/www-root');

test('maps root and normal files inside the root', () => {
  assert.strictEqual(resolveRequest(root, 'mafia://app/'), path.join(root, 'index.html'));
  assert.strictEqual(resolveRequest(root, 'mafia://app/assets/x.png'), path.join(root, 'assets', 'x.png'));
});

test('never resolves outside the root', () => {
  // The URL parser already collapses plain and %2e dot-segments, so these stay inside root.
  for (const u of ['mafia://app/../secret.txt', 'mafia://app/%2e%2e/%2e%2e/etc/passwd']) {
    const f = resolveRequest(root, u);
    assert.ok(f && f.startsWith(root + path.sep), u + ' -> ' + f);
  }
  // Encoded slashes are decoded after parsing: these are the real traversal attempts and must be refused.
  assert.strictEqual(resolveRequest(root, 'mafia://app/a%2f..%2f..%2f..%2fetc'), null);
  assert.strictEqual(resolveRequest(root, 'mafia://app/..%2f..%2fetc%2fpasswd'), null);
  assert.strictEqual(resolveRequest(root, 'mafia://app/%00'), null);
});

test('rejects malformed URLs', () => {
  assert.strictEqual(resolveRequest(root, 'not a url'), null);
});
