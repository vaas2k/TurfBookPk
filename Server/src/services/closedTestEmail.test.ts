import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeClosedTestEmail } from './closedTestEmail.js';

test('closed-test emails are normalized and invalid addresses rejected', () => {
  assert.equal(normalizeClosedTestEmail('  Tester@Example.com '), 'tester@example.com');
  assert.throws(() => normalizeClosedTestEmail('wrong address'), (error: any) => error.code === 'invalid_email');
});
