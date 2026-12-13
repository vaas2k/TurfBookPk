import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const productionEnvironment = {
  ...process.env,
  NODE_ENV: 'production',
  FRONTEND_ORIGINS: 'https://admin.example.test',
  REDIS_URL: 'redis://localhost:6379',
  DATABASE_URL: 'postgres://test:test@localhost:5432/turfbookpk_startup_test',
  JWT_ACCESS_SECRET: 'test-access-secret-for-startup-guard-only',
  SENSITIVE_DATA_HMAC_SECRET: 'test-sensitive-hmac-for-startup-guard-only',
  PAYOUT_ENCRYPTION_KEY: 'test-payout-key-for-startup-guard-only',
  PAYMENT_PII_ENCRYPTION_KEY: 'test-payment-key-for-startup-guard-only',
  PAYMENT_PII_HMAC_SECRET: 'test-payment-hmac-for-startup-guard-only',
  PAYMENT_PROVIDER: 'clink',
  PAYMENT_ENVIRONMENT: 'sandbox',
  CLINK_USERNAME: 'test-user',
  CLINK_PASSWORD: 'test-password',
};

function inspectStartup(flag: string, overrides: Record<string, string> = {}) {
  return spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', "import './src/configs/env.ts'"], {
    cwd: process.cwd(),
    env: { ...productionEnvironment, CLINK_ALLOW_UNVERIFIED_SANDBOX_ACK: flag, ...overrides },
    encoding: 'utf8',
    timeout: 10_000,
  });
}

test('production refuses unsigned sandbox acknowledgments', () => {
  const rejected = inspectStartup('true');
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /Unsigned Clink acknowledgments are forbidden in production/);

  const accepted = inspectStartup('false');
  assert.equal(accepted.status, 0, accepted.stderr);
});

test('production refuses missing database and weak authentication secrets', () => {
  const missingDatabase = inspectStartup('false', { DATABASE_URL: '' });
  assert.equal(missingDatabase.status, 1);
  assert.match(missingDatabase.stderr, /DATABASE_URL must be configured in production/);
  const weakJwt = inspectStartup('false', { JWT_ACCESS_SECRET: 'short' });
  assert.equal(weakJwt.status, 1);
  assert.match(weakJwt.stderr, /JWT_ACCESS_SECRET must contain at least 32 characters/);
});

test('Clink callback secret must be long enough when configured', () => {
  const rejected = inspectStartup('false', { CLINK_CALLBACK_SECRET: 'too-short' });
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /CLINK_CALLBACK_SECRET must contain at least 32 characters/);
});

test('production mock payments require isolated closed-test database and email OTP', () => {
  const normal = inspectStartup('false', { PAYMENT_PROVIDER: 'mock' });
  assert.equal(normal.status, 1);
  assert.match(normal.stderr, /Mock payments are forbidden in production/);

  const sharedDatabase = inspectStartup('false', {
    PAYMENT_PROVIDER: 'mock', CLOSED_TEST_MODE: 'true',
    SMTP_HOST: 'smtp.example.com', SMTP_USER: 'mail-user', SMTP_PASSWORD: 'test-password', SMTP_FROM_EMAIL: 'sender@example.com',
  });
  assert.equal(sharedDatabase.status, 1);
  assert.match(sharedDatabase.stderr, /separate database ending in _closedtest/);

  const closedTest = inspectStartup('false', {
    PAYMENT_PROVIDER: 'mock', CLOSED_TEST_MODE: 'true', DATABASE_URL: 'postgres://test:test@localhost:5432/turfbookpk_closedtest',
    SMTP_HOST: 'smtp.example.com', SMTP_USER: 'mail-user', SMTP_PASSWORD: 'test-password', SMTP_FROM_EMAIL: 'sender@example.com',
    AUTH_OTP_FIXED_CODE: '',
  });
  assert.equal(closedTest.status, 0, closedTest.stderr);
});

test('mock confirmation works in isolated closed testing and stays blocked in normal production', () => {
  const script = "import { MockPaymentProvider } from './src/services/paymentProvider.ts'; await new MockPaymentProvider().confirm({ bookingId: 'test-booking', amount: 1500 });";
  const run = (closedTestMode: boolean) => spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', script], {
    cwd: process.cwd(),
    env: {
      ...productionEnvironment,
      PAYMENT_PROVIDER: closedTestMode ? 'mock' : 'clink',
      CLOSED_TEST_MODE: closedTestMode ? 'true' : 'false',
      DATABASE_URL: closedTestMode ? 'postgres://test:test@localhost:5432/turfbookpk_closedtest' : productionEnvironment.DATABASE_URL,
      SMTP_HOST: 'smtp.example.com', SMTP_USER: 'mail-user', SMTP_PASSWORD: 'test-password', SMTP_FROM_EMAIL: 'sender@example.com',
      AUTH_OTP_FIXED_CODE: '', CLINK_ALLOW_UNVERIFIED_SANDBOX_ACK: 'false',
    },
    encoding: 'utf8',
    timeout: 10_000,
  });
  const allowed = run(true);
  assert.equal(allowed.status, 0, allowed.stderr);
  const blocked = run(false);
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /Mock payment confirmation is disabled in production/);
});

test('reusable reviewer code is limited to a complete isolated closed-test configuration', () => {
  const reviewer = { CLOSED_TEST_REVIEWER_PHONE: '923001234567', CLOSED_TEST_REVIEWER_EMAIL: 'reviewer@example.com', CLOSED_TEST_REVIEWER_CODE: '482731' };
  const normal = inspectStartup('false', reviewer);
  assert.equal(normal.status, 1);
  assert.match(normal.stderr, /only in isolated closed testing/);

  const isolated = {
    PAYMENT_PROVIDER: 'mock', CLOSED_TEST_MODE: 'true', DATABASE_URL: 'postgres://test:test@localhost:5432/turfbookpk_closedtest',
    SMTP_HOST: 'smtp.example.com', SMTP_USER: 'mail-user', SMTP_PASSWORD: 'test-password', SMTP_FROM_EMAIL: 'sender@example.com',
    AUTH_OTP_FIXED_CODE: '',
  };
  const partial = inspectStartup('false', { ...isolated, CLOSED_TEST_REVIEWER_PHONE: reviewer.CLOSED_TEST_REVIEWER_PHONE });
  assert.equal(partial.status, 1);
  assert.match(partial.stderr, /must all be configured together/);
  const allowed = inspectStartup('false', { ...isolated, ...reviewer });
  assert.equal(allowed.status, 0, allowed.stderr);
});
