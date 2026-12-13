import assert from 'node:assert/strict';
import test from 'node:test';
import { AuthRepository } from '../database/authRepository.js';
import { OtpChallenge, StoredRefreshSession, UserProfile } from '../types/auth.js';
import { closedTestReviewerCode, OtpService } from './otpService.js';
import { TokenService } from './tokenService.js';
import { AuthService } from './authService.js';
import { env } from '../configs/env.js';
import { createHash } from 'node:crypto';

class MemoryAuthRepository implements AuthRepository {
  otp: OtpChallenge | null = null;
  sessions = new Map<string, StoredRefreshSession>();
  user: UserProfile = {
    id: '00000000-0000-4000-8000-000000000001', phone: '923001234567', email: null, full_name: 'Test Player',
    city: null, bio: null, preferred_foot: null, preferred_position: null, skill_level: null, role: 'player',
    avatar_url: null, is_verified: true, is_setup_complete: true, is_suspended: false,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };

  async findUserByPhone(): Promise<UserProfile | null> { return this.user; }
  async findUserByEmail(email: string): Promise<UserProfile | null> { return this.user.email === email ? this.user : null; }
  async findUserById(): Promise<UserProfile | null> { return this.user; }
  async createUser(_phone: string, email?: string | null): Promise<UserProfile> { this.user.email = email || null; return this.user; }
  async updateUser(_id: string, changes: Partial<UserProfile>): Promise<UserProfile> { Object.assign(this.user, changes); return this.user; }
  async saveOtp(challenge: OtpChallenge): Promise<void> { this.otp = { ...challenge }; }
  async getOtp(): Promise<OtpChallenge | null> { return this.otp ? { ...this.otp } : null; }
  async deleteOtp(): Promise<void> { this.otp = null; }
  async saveRefreshSession(session: StoredRefreshSession): Promise<void> { this.sessions.set(session.id, { ...session }); }
  async findRefreshSession(tokenHash: string): Promise<StoredRefreshSession | null> {
    return [...this.sessions.values()].find((session) => session.tokenHash === tokenHash) || null;
  }
  async findRefreshSessionById(id: string): Promise<StoredRefreshSession | null> { return this.sessions.get(id) || null; }
  async revokeRefreshSession(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) session.revokedAt = Date.now();
  }
  async rotateRefreshSession(existingId: string, expectedTokenHash: string, replacement: StoredRefreshSession): Promise<boolean> {
    const existing = this.sessions.get(existingId);
    if (!existing || existing.revokedAt || existing.tokenHash !== expectedTokenHash) return false;
    existing.revokedAt = Date.now();
    this.sessions.set(replacement.id, { ...replacement });
    return true;
  }
}

test('OTP resend preserves failed verification attempts within its abuse window', async () => {
  const repository = new MemoryAuthRepository();
  const now = Date.now();
  repository.otp = {
    phone: '923001234567', codeHash: 'old', expiresAt: now + 60_000, attempts: 4,
    requestCount: 1, requestWindowStartedAt: now - 120_000, lastSentAt: now - 61_000,
  };
  await new OtpService(repository).issue('923001234567');
  assert.equal(repository.otp?.attempts, 4);
  assert.equal(repository.otp?.requestCount, 2);
});

test('OTP resend cooldown is enforced', async () => {
  const repository = new MemoryAuthRepository();
  const service = new OtpService(repository);
  await service.issue('923001234567');
  await assert.rejects(service.issue('923001234567'), (error: any) => error.code === 'otp_request_too_soon' && error.statusCode === 429);
});

test('reviewer code is reusable only for its exact closed-test phone and email pair', () => {
  const reviewer = { phone: '923001234567', email: 'reviewer@example.com', code: '482731' };
  assert.equal(closedTestReviewerCode(reviewer.phone, reviewer.email, reviewer), '482731');
  assert.equal(closedTestReviewerCode('923009876543', 'other@example.com', reviewer), null);
  assert.throws(() => closedTestReviewerCode(reviewer.phone, 'other@example.com', reviewer), (error: any) => error.code === 'test_identity_in_use');
  assert.throws(() => closedTestReviewerCode('923009876543', reviewer.email, reviewer), (error: any) => error.code === 'test_identity_in_use');
});

test('closed-test verification locks the phone to the verified email', async () => {
  const previous = env.closedTestMode;
  env.closedTestMode = true;
  const repository = new MemoryAuthRepository();
  const otp = new OtpService(repository);
  const auth = new AuthService(repository, otp, new TokenService(repository));
  const code = '345678';
  const challenge = (email: string): OtpChallenge => ({
    phone: '923001234567', email, codeHash: createHash('sha256').update(code).digest('hex'),
    expiresAt: Date.now() + 60_000, attempts: 0, requestCount: 1,
    requestWindowStartedAt: Date.now(), lastSentAt: Date.now(),
  });
  try {
    repository.otp = challenge('tester@example.com');
    const result = await auth.verifyOtp('923001234567', code);
    assert.equal(result.user.email, 'tester@example.com');
    await assert.rejects(auth.updateProfile(result.user.id, { email: 'other@example.com' }), (error: any) => error.code === 'test_identity_locked');
    await assert.rejects(otp.issue('923001234567', 'other@example.com'), (error: any) => error.code === 'test_identity_in_use');
    repository.otp = challenge('other@example.com');
    await assert.rejects(auth.verifyOtp('923001234567', code), (error: any) => error.code === 'test_identity_in_use');
  } finally {
    env.closedTestMode = previous;
  }
});

test('pre-provisioned closed-test administrator becomes verified only after the matching email OTP', async () => {
  const previous = env.closedTestMode;
  env.closedTestMode = true;
  const repository = new MemoryAuthRepository();
  repository.user.email = 'owner@example.com';
  repository.user.role = 'admin';
  repository.user.is_verified = false;
  const code = '456789';
  repository.otp = {
    phone: repository.user.phone!, email: repository.user.email,
    codeHash: createHash('sha256').update(code).digest('hex'),
    expiresAt: Date.now() + 60_000, attempts: 0, requestCount: 1,
    requestWindowStartedAt: Date.now(), lastSentAt: Date.now(),
  };
  try {
    const auth = new AuthService(repository, new OtpService(repository), new TokenService(repository));
    const result = await auth.verifyOtp(repository.user.phone!, code);
    assert.equal(result.profile.role, 'admin');
    assert.equal(result.profile.is_verified, true);
  } finally {
    env.closedTestMode = previous;
  }
});

test('refresh token rotation has exactly one winner and revokes the old access token', async () => {
  const repository = new MemoryAuthRepository();
  const service = new TokenService(repository);
  const original = await service.createSession(repository.user);
  const attempts = await Promise.allSettled([service.refresh(original.refreshToken), service.refresh(original.refreshToken)]);
  assert.equal(attempts.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(attempts.filter((result) => result.status === 'rejected').length, 1);
  await assert.rejects(service.authenticateAccessToken(original.accessToken), (error: any) => error.code === 'unauthorized');
});

test('logout identifies the session owner and revokes only that session', async () => {
  const repository = new MemoryAuthRepository();
  const service = new TokenService(repository);
  const session = await service.createSession(repository.user);
  assert.deepEqual(await service.revoke(session.refreshToken), { userId: repository.user.id, sessionId: service.verifyAccessToken(session.accessToken).sessionId });
  await assert.rejects(service.authenticateAccessToken(session.accessToken), (error: any) => error.code === 'unauthorized');
  assert.equal(await service.revoke('unknown-refresh-token'), null);
});

test('suspension blocks existing access, refresh, and new sessions', async () => {
  const repository = new MemoryAuthRepository();
  const service = new TokenService(repository);
  const session = await service.createSession(repository.user);
  repository.user.is_suspended = true;
  await assert.rejects(service.authenticateAccessToken(session.accessToken), (error: any) => error.code === 'account_suspended');
  await assert.rejects(service.refresh(session.refreshToken), (error: any) => error.code === 'account_suspended');
  await assert.rejects(service.createSession(repository.user), (error: any) => error.code === 'account_suspended');
});
