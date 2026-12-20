import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingNotificationTime } from './bookingNotificationTime.js';

test('vendor booking alerts show the local date and readable slot time', () => {
  assert.equal(bookingNotificationTime({ date: '2026-12-12', startTime: '16:00', endTime: '17:00' }), 'Sat, 12 Dec, 4:00 PM–5:00 PM');
  assert.equal(bookingNotificationTime({ date: '2026-12-12', endDate: '2026-12-13', startTime: '23:30', endTime: '00:30' }), 'Sat, 12 Dec, 11:30 PM–12:30 AM next day');
});
