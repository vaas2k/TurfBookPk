import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { AuthService } from '../services/authService.js';
import { TokenService } from '../services/tokenService.js';
import { AppError } from '../helpers/errors.js';
import { db } from '../database/client.js';
import { accountDeletionRequests, pushTokens } from '../database/schema.js';
import { and, eq } from 'drizzle-orm';
import { env } from '../configs/env.js';

function bodyString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
  ) {}

  requestOtp = async (request: Request, response: Response): Promise<void> => {
    await this.authService.requestOtp(bodyString(request.body?.phone), bodyString(request.body?.email));
    response.status(202).json({ message: env.closedTestMode ? 'Verification code sent to your registered test email' : 'Verification code sent' });
  };

  verifyOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.verifyOtp(
      bodyString(request.body?.phone),
      bodyString(request.body?.code),
    );
    response.json(result);
  };


  refresh = async (request: Request, response: Response): Promise<void> => {
    const refreshToken = bodyString(request.body?.refreshToken);
    if (!refreshToken) throw new AppError('unauthorized', 'Refresh token is required', 401);
    const result = await this.tokenService.refresh(refreshToken);
    response.json({
      user: { id: result.user.id, phone: result.user.phone, email: result.user.email },
      profile: result.user,
      session: result.session,
    });
  };

  logout = async (request: Request, response: Response): Promise<void> => {
    const refreshToken = bodyString(request.body?.refreshToken);
    const pushToken = bodyString(request.body?.pushToken).trim();
    if (pushToken && !/^(Exponent|Expo)PushToken\[[^\]]+\]$/.test(pushToken)) {
      throw new AppError('invalid_push_token', 'A valid Expo push token is required', 422);
    }
    if (refreshToken) {
      const session = await this.tokenService.revoke(refreshToken);
      if (session) {
        await db.delete(pushTokens).where(eq(pushTokens.sessionId, session.sessionId));
        if (pushToken) await db.delete(pushTokens).where(and(eq(pushTokens.userId, session.userId), eq(pushTokens.token, pushToken)));
      }
    }
    response.status(204).send();
  };

  me = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const profile = await this.authService.getProfile(request.auth.userId);
    response.json({ user: { id: profile.id, phone: profile.phone, email: profile.email }, profile });
  };

  updateMe = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const profile = await this.authService.updateProfile(request.auth.userId, request.body || {});
    response.json({ user: { id: profile.id, phone: profile.phone, email: profile.email }, profile });
  };

  deletionRequest = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const record = (await db.select({ status: accountDeletionRequests.status, requestedAt: accountDeletionRequests.requestedAt })
      .from(accountDeletionRequests).where(eq(accountDeletionRequests.userId, request.auth.userId)).limit(1))[0];
    response.json({ status: record?.status ?? null, requested_at: record?.requestedAt ?? null });
  };

  requestDeletion = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const record = (await db.insert(accountDeletionRequests).values({ userId: request.auth.userId })
      .onConflictDoNothing({ target: accountDeletionRequests.userId }).returning({ id: accountDeletionRequests.id }))[0];
    const status = record ? 'pending' : (await db.select({ status: accountDeletionRequests.status }).from(accountDeletionRequests)
      .where(eq(accountDeletionRequests.userId, request.auth.userId)).limit(1))[0]?.status ?? 'pending';
    response.status(record ? 202 : 200).json({ status, message: 'Your account deletion request was received. Our team will review any outstanding bookings, refunds, or required financial records before removing your account data.' });
  };
}
