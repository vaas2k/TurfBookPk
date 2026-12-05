import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultNotificationPreferences, parseNotificationPreferences, pushPreferenceFor } from './notificationPreferences.js';

test('notification preferences require all four boolean choices', () => {
  assert.deepEqual(parseNotificationPreferences(defaultNotificationPreferences), defaultNotificationPreferences);
  assert.throws(() => parseNotificationPreferences({ ...defaultNotificationPreferences, promotions: 'yes' }));
  assert.throws(() => parseNotificationPreferences({ booking_updates: true }));
  assert.throws(() => parseNotificationPreferences({ ...defaultNotificationPreferences, extra: true }));
});

test('push categories keep critical verification messages outside optional toggles', () => {
  assert.equal(pushPreferenceFor('booking', 'Booking confirmed'), 'booking_updates');
  assert.equal(pushPreferenceFor('booking', 'Your match is starting now'), 'match_reminders');
  assert.equal(pushPreferenceFor('booking', 'New booking'), 'vendor_alerts');
  assert.equal(pushPreferenceFor('promotion', 'Special offer'), 'promotions');
  assert.equal(pushPreferenceFor('vendor_verification', 'Verification update'), null);
});
