import { and, desc, eq, lt, or, sql } from 'drizzle-orm';
import { Response } from 'express';
import { db } from '../database/client.js';
import { notifications, pushTokens, users } from '../database/schema.js';
import { AppError } from '../helpers/errors.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { nextPaginationCursor, parsePaginationCursor } from '../services/paginationCursor.js';
import { parseNotificationPreferences } from '../services/notificationPreferences.js';

function notificationId(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || !value) throw new AppError('invalid_request', 'Notification id is required', 422);
  return value;
}

function pagination(request: AuthenticatedRequest): { page: number; limit: number; offset: number } {
  const parse = (value: unknown, name: string, fallback: number, max: number): number => {
    if (value === undefined || value === '') return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new AppError('invalid_pagination', `${name} must be a whole number`, 422);
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 1 || number > max) throw new AppError('invalid_pagination', `${name} must be between 1 and ${max}`, 422);
    return number;
  };
  const page = parse(request.query.page, 'Page', 1, 10_000);
  const limit = parse(request.query.limit, 'Limit', 50, 100);
  return { page, limit, offset: (page - 1) * limit };
}

function audience(request: AuthenticatedRequest): 'player' | 'vendor' | 'admin' | null {
  const value = request.query.audience;
  if (value === undefined) return null;
  if (value === 'player' || value === 'vendor' || value === 'admin') return value;
  throw new AppError('invalid_notification_audience', 'Choose player, vendor, or admin notifications', 422);
}

export class NotificationController {
  registerPushToken = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const token = typeof request.body?.token === 'string' ? request.body.token.trim() : '';
    const platform = typeof request.body?.platform === 'string' ? request.body.platform.trim().slice(0, 20) : 'unknown';
    if (!/^ExponentPushToken\[.+\]$|^ExpoPushToken\[.+\]$/.test(token)) throw new AppError('invalid_push_token', 'A valid Expo push token is required', 422);
    await db.insert(pushTokens).values({ userId: request.auth.userId, sessionId: request.auth.sessionId, token, platform, updatedAt: new Date() }).onConflictDoUpdate({ target: pushTokens.token, set: { userId: request.auth.userId, sessionId: request.auth.sessionId, platform, updatedAt: new Date() } });
    response.status(204).send();
  };
  unregisterPushToken = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const token = typeof request.body?.token === 'string' ? request.body.token.trim() : '';
    if (!/^ExponentPushToken\[.+\]$|^ExpoPushToken\[.+\]$/.test(token)) throw new AppError('invalid_push_token', 'A valid Expo push token is required', 422);
    await db.delete(pushTokens).where(and(eq(pushTokens.token, token), eq(pushTokens.userId, request.auth.userId)));
    response.status(204).send();
  };
  getPreferences = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const [user] = await db.select({ preferences: users.notificationPreferences }).from(users).where(eq(users.id, request.auth.userId)).limit(1);
    if (!user) throw new AppError('not_found', 'Account was not found', 404);
    response.json({ preferences: user.preferences });
  };
  updatePreferences = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    let preferences;
    try { preferences = parseNotificationPreferences(request.body); }
    catch { throw new AppError('invalid_notification_preferences', 'Choose true or false for each notification setting', 422); }
    const [user] = await db.update(users).set({ notificationPreferences: preferences, updatedAt: new Date() }).where(eq(users.id, request.auth.userId)).returning({ preferences: users.notificationPreferences });
    if (!user) throw new AppError('not_found', 'Account was not found', 404);
    response.json({ preferences: user.preferences });
  };
  list = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const { page, limit, offset } = pagination(request);
    const cursor = parsePaginationCursor(request.query.cursor);
    const selectedAudience = audience(request);
    const condition = and(eq(notifications.userId, request.auth.userId), selectedAudience ? eq(notifications.audience, selectedAudience) : undefined);
    const totalForUser = sql<number>`(select count(*)::int from notifications totals where totals.user_id = ${request.auth.userId} and (${selectedAudience}::text is null or totals.audience = ${selectedAudience}))`;
    const unreadForUser = sql<number>`(select count(*)::int from notifications unread where unread.user_id = ${request.auth.userId} and unread.is_read = false and (${selectedAudience}::text is null or unread.audience = ${selectedAudience}))`;
    const rows = await db.select({ notification: notifications, total: totalForUser, unreadCount: unreadForUser }).from(notifications)
      .where(and(condition, cursor ? or(lt(notifications.createdAt, cursor.createdAt), and(eq(notifications.createdAt, cursor.createdAt), lt(notifications.id, cursor.id))) : undefined))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit + 1).offset(cursor ? 0 : offset);
    const pageRows = rows.slice(0, limit);
    const total = Number(rows[0]?.total ?? 0);
    const unreadCount = Number(rows[0]?.unreadCount ?? 0);
    response.json({ notifications: pageRows.map((row) => row.notification), unread_count: unreadCount, pagination: { page, limit, total, has_more: rows.length > limit, next_cursor: rows.length > limit ? nextPaginationCursor(pageRows.at(-1)?.notification) : null } });
  };

  markRead = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const [row] = await db.update(notifications).set({ isRead: true })
      .where(and(eq(notifications.id, notificationId(request.params.id)), eq(notifications.userId, request.auth.userId)))
      .returning();
    if (!row) throw new AppError('not_found', 'Notification was not found', 404);
    response.json({ notification: row });
  };

  markAllRead = async (request: AuthenticatedRequest, response: Response): Promise<void> => {
    if (!request.auth) throw new AppError('unauthorized', 'Authentication is required', 401);
    const selectedAudience = audience(request);
    await db.update(notifications).set({ isRead: true }).where(and(eq(notifications.userId, request.auth.userId), selectedAudience ? eq(notifications.audience, selectedAudience) : undefined));
    response.status(204).send();
  };
}
