const test = require('node:test');
const assert = require('node:assert');
const {
  isDisposableEmail,
  isRoleEmail,
  isFreeEmail,
  hasPlusAlias,
  isTypoDomain,
  isTempMail
} = require('../src/email');

test('Email validation tests', async (t) => {
  await t.test('isDisposableEmail static', async () => {
    const result = await isDisposableEmail('test@duck.com', { dnsFallback: false });
    assert.strictEqual(result.flagged, true);
    assert.strictEqual(result.reason, 'disposable');
  });

  await t.test('isDisposableEmail catch-all fallback', async () => {
    // using an invalid domain, timeout should fail open to false
    const result = await isDisposableEmail('test@invalid.local', { checkCatchAll: true, timeoutMs: 100 });
    assert.strictEqual(result.flagged, false);
  });

  await t.test('isTempMail (legacy sync)', () => {
    assert.strictEqual(isTempMail('test@duck.com'), true);
    assert.strictEqual(isTempMail('test@gmail.com'), false);
  });

  await t.test('isRoleEmail', () => {
    assert.strictEqual(isRoleEmail('admin@example.com').flagged, true);
    assert.strictEqual(isRoleEmail('admin+test@example.com').flagged, true);
    assert.strictEqual(isRoleEmail('user@example.com').flagged, false);
  });

  await t.test('isFreeEmail', () => {
    assert.strictEqual(isFreeEmail('user@gmail.com').flagged, true);
    assert.strictEqual(isFreeEmail('user@custom.com').flagged, false);
  });

  await t.test('hasPlusAlias', () => {
    assert.strictEqual(hasPlusAlias('user+123@gmail.com').flagged, true);
    assert.strictEqual(hasPlusAlias('user@gmail.com').flagged, false);
  });

  await t.test('isTypoDomain', () => {
    assert.strictEqual(isTypoDomain('user@gmai.com').flagged, true);
    assert.strictEqual(isTypoDomain('user@gamil.com').flagged, true); // Transposition
    assert.strictEqual(isTypoDomain('user@gmail.com').flagged, false);
    assert.strictEqual(isTypoDomain('user@mail.com').flagged, false); // Whitelist
    assert.strictEqual(isTypoDomain('user@custom.com').flagged, false);
  });
});
