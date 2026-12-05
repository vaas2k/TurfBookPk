import { and, eq, sql } from 'drizzle-orm';
import { db } from '../database/client.js';
import { accountDeletionRequests, adminAuditLogs, bookingOrders, bookings, favoriteGrounds, financialDisputes, groundManagers, grounds, notifications, otpChallenges, paymentAttempts, paymentBillingProfiles, pushTokens, recentlyViewedGrounds, refreshSessions, refundBankProfiles, refundCases, reviewReports, reviews, users, vendorPayouts, vendorVerificationDocuments, vendorVerifications, vendors } from '../database/schema.js';
import { AppError } from '../helpers/errors.js';
import type { ObjectStorageProvider } from './objectStorageProvider.js';

type DeletionBlocker = 'active_booking' | 'unresolved_payment' | 'unresolved_refund' | 'open_dispute' | 'active_ground' | 'vendor_finances';

export async function deletionBlockers(userId: string): Promise<DeletionBlocker[]> {
  const vendor = (await db.select({ id: vendors.id }).from(vendors).where(eq(vendors.userId, userId)).limit(1))[0];
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  const [activeBooking, pendingOrder, pendingPayment, pendingRefund, openDispute, activeGround, vendorFinance] = await Promise.all([
    db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.playerId, userId), sql`(${bookings.status} = 'pending_payment' OR (${bookings.status} = 'confirmed' AND ${bookings.date} >= ${today}))`)).limit(1),
    db.select({ id: bookingOrders.id }).from(bookingOrders).where(and(eq(bookingOrders.playerId, userId), eq(bookingOrders.status, 'pending_payment'))).limit(1),
    db.select({ id: paymentAttempts.id }).from(paymentAttempts).where(and(eq(paymentAttempts.playerId, userId), sql`(${paymentAttempts.status} IN ('pending', 'refund_pending') OR ${paymentAttempts.reviewStatus} = 'manual_review')`)).limit(1),
    db.select({ id: refundCases.id }).from(refundCases).where(and(eq(refundCases.playerId, userId), sql`${refundCases.status} NOT IN ('completed', 'rejected')`)).limit(1),
    db.select({ id: financialDisputes.id }).from(financialDisputes).where(and(eq(financialDisputes.playerId, userId), sql`${financialDisputes.status} <> 'resolved'`)).limit(1),
    vendor ? db.select({ id: grounds.id }).from(grounds).where(eq(grounds.vendorId, vendor.id)).limit(1) : Promise.resolve([]),
    vendor ? db.select({ id: vendorPayouts.id }).from(vendorPayouts).where(and(eq(vendorPayouts.vendorId, vendor.id), sql`${vendorPayouts.status} <> 'paid'`)).limit(1) : Promise.resolve([]),
  ]);
  const result: DeletionBlocker[] = [];
  if (activeBooking.length || pendingOrder.length) result.push('active_booking');
  if (pendingPayment.length) result.push('unresolved_payment');
  if (pendingRefund.length) result.push('unresolved_refund');
  if (openDispute.length) result.push('open_dispute');
  if (activeGround.length) result.push('active_ground');
  if (vendorFinance.length) result.push('vendor_finances');
  return result;
}

function ownedStorageKey(url: string | null, ownerId: string): string | null {
  if (!url) return null;
  const marker = `/v1/turfbookpk/${ownerId}/`;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith('.cloudinary.com')) return null;
    const index = parsed.pathname.indexOf(marker);
    return index < 0 ? null : decodeURIComponent(parsed.pathname.slice(index + 4));
  } catch { return null; }
}

export async function fulfilAccountDeletion(requestId: string, actorId: string, storage?: ObjectStorageProvider): Promise<{ status: 'completed'; retained_financial_history: boolean }> {
  const request = (await db.select().from(accountDeletionRequests).where(eq(accountDeletionRequests.id, requestId)).limit(1))[0];
  if (!request) throw new AppError('not_found', 'Deletion request was not found', 404);
  if (request.status === 'completed') return { status: 'completed', retained_financial_history: true };
  if (request.userId === actorId) throw new AppError('invalid_request', 'Another administrator must process your account deletion', 409);
  const person = (await db.select().from(users).where(eq(users.id, request.userId)).limit(1))[0];
  if (!person) throw new AppError('not_found', 'User was not found', 404);
  if (person.role === 'admin') throw new AppError('invalid_request', 'Administrator accounts require a separate owner-reviewed process', 409);
  const blockers = await deletionBlockers(request.userId);
  if (blockers.length) {
    await db.update(accountDeletionRequests).set({ status: 'in_review', blockedReason: blockers.join(', '), reviewedBy: actorId, reviewedAt: new Date() }).where(eq(accountDeletionRequests.id, requestId));
    throw new AppError('deletion_blocked', `Resolve these items first: ${blockers.join(', ')}`, 409);
  }

  const vendor = (await db.select({ id: vendors.id, businessLogo: vendors.businessLogo, businessCoverImage: vendors.businessCoverImage }).from(vendors).where(eq(vendors.userId, request.userId)).limit(1))[0];
  const documents = vendor ? await db.select({ key: vendorVerificationDocuments.storageKey }).from(vendorVerificationDocuments)
    .innerJoin(vendorVerifications, eq(vendorVerificationDocuments.verificationId, vendorVerifications.id))
    .where(eq(vendorVerifications.vendorId, vendor.id)) : [];
  const disputes = await db.select({ keys: financialDisputes.playerEvidenceKeys }).from(financialDisputes).where(eq(financialDisputes.playerId, request.userId));
  const mediaKeys = [...new Set([...documents.map(({ key }) => key), ...disputes.flatMap(({ keys }) => keys),
    ownedStorageKey(person.avatarUrl, request.userId), ownedStorageKey(vendor?.businessLogo ?? null, request.userId),
    ownedStorageKey(vendor?.businessCoverImage ?? null, request.userId)].filter((key): key is string => Boolean(key)))];
  if (mediaKeys.length && !storage) throw new AppError('storage_not_configured', 'Media deletion is not configured', 503);
  for (const key of mediaKeys) await storage!.deleteObject({ ownerId: request.userId, key });

  await db.transaction(async (tx) => {
    const locked = await tx.execute(sql`SELECT id, status FROM account_deletion_requests WHERE id = ${requestId} FOR UPDATE`);
    if (locked.length === 0) throw new AppError('not_found', 'Deletion request was not found', 404);
    if (locked[0]?.status === 'completed') return;
    // Keep deidentified booking/payment rows for reconciliation; remove the
    // account's contact details, private billing data, sessions, and discovery data.
    await tx.delete(refreshSessions).where(eq(refreshSessions.userId, request.userId));
    if (person.phone) await tx.delete(otpChallenges).where(eq(otpChallenges.phone, person.phone));
    await tx.delete(pushTokens).where(eq(pushTokens.userId, request.userId));
    await tx.delete(notifications).where(eq(notifications.userId, request.userId));
    await tx.delete(favoriteGrounds).where(eq(favoriteGrounds.userId, request.userId));
    await tx.delete(recentlyViewedGrounds).where(eq(recentlyViewedGrounds.userId, request.userId));
    await tx.delete(paymentBillingProfiles).where(eq(paymentBillingProfiles.userId, request.userId));
    await tx.delete(refundBankProfiles).where(eq(refundBankProfiles.playerId, request.userId));
    await tx.update(refundCases).set({ bankName: null, accountTitle: null, accountCiphertext: null, accountLastFour: null, adminNotes: null }).where(eq(refundCases.playerId, request.userId));
    await tx.update(bookings).set({ notes: null, checkInTokenHash: null, checkInCodeHash: null, cancellationReason: null }).where(eq(bookings.playerId, request.userId));
    const reviewedGrounds = await tx.select({ groundId: reviews.groundId }).from(reviews).where(eq(reviews.playerId, request.userId));
    await tx.delete(reviewReports).where(eq(reviewReports.reporterId, request.userId));
    await tx.delete(reviews).where(eq(reviews.playerId, request.userId));
    for (const groundId of new Set(reviewedGrounds.map((row) => row.groundId))) {
      const [stats] = await tx.select({ rating: sql<number>`coalesce(round(avg(${reviews.rating})::numeric, 2), 0)`, total: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.groundId, groundId));
      await tx.update(grounds).set({ rating: stats?.rating ?? 0, totalReviews: stats?.total ?? 0, updatedAt: new Date() }).where(eq(grounds.id, groundId));
    }
    await tx.update(financialDisputes).set({ description: 'Account deleted', playerEvidenceKeys: [] }).where(eq(financialDisputes.playerId, request.userId));
    if (person.phone) await tx.delete(groundManagers).where(eq(groundManagers.phone, person.phone));
    if (vendor) {
      await tx.delete(vendorVerifications).where(eq(vendorVerifications.vendorId, vendor.id));
      await tx.update(vendors).set({ businessName: 'Deleted business', businessPhone: 'deleted', businessCity: '',
        businessDescription: null, businessLogo: null, businessCoverImage: null,
        isActive: false, isVerified: false, verificationStatus: 'suspended', verificationReason: null,
        updatedAt: new Date() }).where(eq(vendors.id, vendor.id));
    }
    await tx.update(users).set({ phone: null, email: null, fullName: 'Deleted account', city: null, bio: null,
      preferredFoot: null, preferredPosition: null, skillLevel: null, avatarUrl: null, isSuspended: true,
      isSetupComplete: false, deletedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, request.userId));
    await tx.update(accountDeletionRequests).set({ status: 'completed', blockedReason: null, reviewedAt: new Date(), reviewedBy: actorId }).where(eq(accountDeletionRequests.id, requestId));
    await tx.insert(adminAuditLogs).values({ actorId, action: 'account_deletion_completed', targetType: 'user', targetId: request.userId,
      reason: 'Account deidentified; transaction history retained for reconciliation', metadata: { request_id: requestId } });
  });
  return { status: 'completed', retained_financial_history: true };
}
