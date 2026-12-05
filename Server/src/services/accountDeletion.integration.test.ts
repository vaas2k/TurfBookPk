import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { eq } from 'drizzle-orm';
import { db, sql } from '../database/client.js';
import { accountDeletionRequests, adminAuditLogs, bookings, grounds, refreshSessions, reviews, slots, users, vendors } from '../database/schema.js';
import { deletionBlockers, fulfilAccountDeletion } from './accountDeletion.js';

after(async () => { await sql.end(); });


test('fulfilment revokes sessions and deidentifies an eligible account once', async () => {
  const suffix = randomUUID();
  const [admin] = await db.insert(users).values({ phone: `admin-${suffix}`, role: 'admin', fullName: 'Test administrator' }).returning();
  const [person] = await db.insert(users).values({ phone: `player-${suffix}`, email: `${suffix}@example.test`, fullName: 'Private Person', city: 'Islamabad', bio: 'Private bio' }).returning();
  assert.ok(admin && person);
  const [request] = await db.insert(accountDeletionRequests).values({ userId: person.id }).returning();
  assert.ok(request);
  const imageKey = `turfbookpk/${person.id}/avatar/${suffix}`;
  await db.update(users).set({ avatarUrl: `https://res.cloudinary.com/test/image/upload/f_auto,q_auto/v1/${imageKey}` }).where(eq(users.id, person.id));
  const deletedMedia: string[] = [];
  const storage = { deleteObject: async ({ key }: { key: string }) => { deletedMedia.push(key); } } as any;
  await db.insert(refreshSessions).values({ id: randomUUID(), userId: person.id, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 86_400_000) });
  try {
    assert.deepEqual(await deletionBlockers(person.id), []);
    assert.deepEqual(await fulfilAccountDeletion(request.id, admin.id, storage), { status: 'completed', retained_financial_history: true });
    assert.deepEqual(await fulfilAccountDeletion(request.id, admin.id, storage), { status: 'completed', retained_financial_history: true });
    assert.deepEqual(deletedMedia, [imageKey]);
    const [deleted] = await db.select().from(users).where(eq(users.id, person.id));
    assert.equal(deleted?.phone, null);
    assert.equal(deleted?.email, null);
    assert.equal(deleted?.fullName, 'Deleted account');
    assert.equal(deleted?.bio, null);
    assert.equal(deleted?.isSuspended, true);
    assert.ok(deleted?.deletedAt);
    assert.equal((await db.select().from(refreshSessions).where(eq(refreshSessions.userId, person.id))).length, 0);
    assert.equal((await db.select().from(adminAuditLogs).where(eq(adminAuditLogs.actorId, admin.id))).length, 1);
    await assert.rejects(sql`INSERT INTO booking_orders (order_number, player_id, total_amount, idempotency_key) VALUES (${`deleted-${suffix}`}, ${person.id}, 1000, ${`deleted-${suffix}`})`, (error: any) => error.code === '23514');
  } finally {
    await db.delete(adminAuditLogs).where(eq(adminAuditLogs.actorId, admin.id));
    await db.delete(accountDeletionRequests).where(eq(accountDeletionRequests.userId, person.id));
    await db.delete(users).where(eq(users.id, person.id));
    await db.delete(users).where(eq(users.id, admin.id));
  }
});

test('an active booking prevents account deletion and leaves the account usable', async () => {
  const suffix = randomUUID();
  const [admin] = await db.insert(users).values({ phone: `admin-${suffix}`, role: 'admin' }).returning();
  const [person] = await db.insert(users).values({ phone: `player-${suffix}`, fullName: 'Keep Me' }).returning();
  const [owner] = await db.insert(users).values({ phone: `owner-${suffix}` }).returning();
  assert.ok(admin && person && owner);
  const [vendor] = await db.insert(vendors).values({ userId: owner.id, businessName: 'Test turf', businessPhone: '03000000000', businessCity: 'Islamabad' }).returning();
  assert.ok(vendor);
  const [ground] = await db.insert(grounds).values({ vendorId: vendor.id, title: 'Test ground', location: 'Islamabad', city: 'Islamabad', address: 'Test address', pricePerHour: 1000 }).returning();
  assert.ok(ground);
  const date = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  const [slot] = await db.insert(slots).values({ groundId: ground.id, date, startTime: '18:00', endTime: '19:00', price: 1000 }).returning();
  assert.ok(slot);
  const [booking] = await db.insert(bookings).values({ bookingNumber: `deletion-${suffix}`, playerId: person.id, vendorId: vendor.id, groundId: ground.id, slotId: slot.id, date, startTime: '18:00', endTime: '19:00', totalAmount: 1000, vendorAmount: 1000, status: 'confirmed', paymentStatus: 'paid' }).returning();
  const [request] = await db.insert(accountDeletionRequests).values({ userId: person.id }).returning();
  assert.ok(booking && request);
  try {
    assert.ok((await deletionBlockers(person.id)).includes('active_booking'));
    await assert.rejects(fulfilAccountDeletion(request.id, admin.id), (error: any) => error.code === 'deletion_blocked');
    const [stillThere] = await db.select().from(users).where(eq(users.id, person.id));
    assert.equal(stillThere?.phone, `player-${suffix}`);
    assert.equal(stillThere?.deletedAt, null);
  } finally {
    await db.delete(accountDeletionRequests).where(eq(accountDeletionRequests.userId, person.id));
    await db.delete(bookings).where(eq(bookings.id, booking.id));
    await db.delete(slots).where(eq(slots.id, slot.id));
    await db.delete(grounds).where(eq(grounds.id, ground.id));
    await db.delete(vendors).where(eq(vendors.id, vendor.id));
    await db.delete(users).where(eq(users.id, person.id));
    await db.delete(users).where(eq(users.id, owner.id));
    await db.delete(users).where(eq(users.id, admin.id));
  }
});

test('a vendor without grounds is deidentified with the account', async () => {
  const suffix = randomUUID();
  const [admin] = await db.insert(users).values({ phone: `admin-${suffix}`, role: 'admin' }).returning();
  const [person] = await db.insert(users).values({ phone: `vendor-${suffix}`, role: 'vendor' }).returning();
  assert.ok(admin && person);
  const [vendor] = await db.insert(vendors).values({ userId: person.id, businessName: 'Private Business', businessPhone: '03001112222', businessCity: 'Rawalpindi' }).returning();
  const [request] = await db.insert(accountDeletionRequests).values({ userId: person.id }).returning();
  assert.ok(vendor && request);
  try {
    await fulfilAccountDeletion(request.id, admin.id);
    const [masked] = await db.select().from(vendors).where(eq(vendors.id, vendor.id));
    assert.equal(masked?.businessName, 'Deleted business');
    assert.equal(masked?.businessPhone, 'deleted');
    assert.equal(masked?.isActive, false);
  } finally {
    await db.delete(adminAuditLogs).where(eq(adminAuditLogs.actorId, admin.id));
    await db.delete(accountDeletionRequests).where(eq(accountDeletionRequests.userId, person.id));
    await db.delete(vendors).where(eq(vendors.id, vendor.id));
    await db.delete(users).where(eq(users.id, person.id));
    await db.delete(users).where(eq(users.id, admin.id));
  }
});

test('historical bookings survive while the deleted player review is removed', async () => {
  const suffix = randomUUID();
  const [admin] = await db.insert(users).values({ phone: `admin-${suffix}`, role: 'admin' }).returning();
  const [person] = await db.insert(users).values({ phone: `player-${suffix}` }).returning();
  const [owner] = await db.insert(users).values({ phone: `owner-${suffix}` }).returning();
  assert.ok(admin && person && owner);
  const [vendor] = await db.insert(vendors).values({ userId: owner.id, businessName: 'Test turf', businessPhone: '03000000000', businessCity: 'Islamabad' }).returning();
  assert.ok(vendor);
  const [ground] = await db.insert(grounds).values({ vendorId: vendor.id, title: 'Test ground', location: 'Islamabad', city: 'Islamabad', address: 'Test address', pricePerHour: 1000, rating: 5, totalReviews: 1 }).returning();
  assert.ok(ground);
  const date = new Date(Date.now() - 2 * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  const [slot] = await db.insert(slots).values({ groundId: ground.id, date, startTime: '18:00', endTime: '19:00', price: 1000 }).returning();
  assert.ok(slot);
  const [booking] = await db.insert(bookings).values({ bookingNumber: `deleted-history-${suffix}`, playerId: person.id, vendorId: vendor.id, groundId: ground.id, slotId: slot.id, date, startTime: '18:00', endTime: '19:00', totalAmount: 1000, vendorAmount: 1000, status: 'completed', paymentStatus: 'paid' }).returning();
  assert.ok(booking);
  await db.insert(reviews).values({ bookingId: booking.id, groundId: ground.id, playerId: person.id, rating: 5, comment: 'Private review' });
  const [request] = await db.insert(accountDeletionRequests).values({ userId: person.id }).returning();
  assert.ok(request);
  try {
    await fulfilAccountDeletion(request.id, admin.id);
    assert.equal((await db.select().from(bookings).where(eq(bookings.id, booking.id))).length, 1);
    assert.equal((await db.select().from(reviews).where(eq(reviews.playerId, person.id))).length, 0);
    const [updatedGround] = await db.select().from(grounds).where(eq(grounds.id, ground.id));
    assert.equal(updatedGround?.totalReviews, 0);
    assert.equal(updatedGround?.rating, 0);
  } finally {
    await db.delete(adminAuditLogs).where(eq(adminAuditLogs.actorId, admin.id));
    await db.delete(accountDeletionRequests).where(eq(accountDeletionRequests.userId, person.id));
    await db.delete(bookings).where(eq(bookings.id, booking.id));
    await db.delete(slots).where(eq(slots.id, slot.id));
    await db.delete(grounds).where(eq(grounds.id, ground.id));
    await db.delete(vendors).where(eq(vendors.id, vendor.id));
    await db.delete(users).where(eq(users.id, person.id));
    await db.delete(users).where(eq(users.id, owner.id));
    await db.delete(users).where(eq(users.id, admin.id));
  }
});
