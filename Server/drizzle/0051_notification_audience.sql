ALTER TABLE notifications ADD COLUMN audience text NOT NULL DEFAULT 'player';

UPDATE notifications SET audience = 'vendor'
WHERE type = 'ground_verification'
   OR (type = 'booking' AND title IN ('New booking', 'New paid booking', 'Recurring slot paid'));

UPDATE notifications SET audience = 'vendor'
WHERE type IN ('booking', 'dispute')
  AND title IN ('Booking cancelled', 'Player reported a match issue', 'Dispute decision recorded')
  AND EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.id::text = notifications.data->>'bookingId'
      AND b.player_id <> notifications.user_id
  );

UPDATE notifications SET audience = 'admin' WHERE type = 'payment_review';

CREATE INDEX notifications_user_audience_created_idx
  ON notifications (user_id, audience, created_at DESC, id DESC);
