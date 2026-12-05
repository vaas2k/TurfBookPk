import assert from 'node:assert/strict';
import test from 'node:test';
import { isClinkCallbackAuthorized } from './clinkCallbackAuth.js';

const secret = 'sandbox-callback-secret-for-isolated-test-2026';

test('Clink callback accepts only the exact configured server secret', () => {
  assert.equal(isClinkCallbackAuthorized(secret, secret), true);
  assert.equal(isClinkCallbackAuthorized(undefined, secret), false);
  assert.equal(isClinkCallbackAuthorized('', secret), false);
  assert.equal(isClinkCallbackAuthorized(`${secret}x`, secret), false);
  assert.equal(isClinkCallbackAuthorized(secret.slice(0, -1), secret), false);
  assert.equal(isClinkCallbackAuthorized(secret, ''), false);
});
