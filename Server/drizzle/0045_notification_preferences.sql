ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL DEFAULT '{"booking_updates":true,"match_reminders":true,"vendor_alerts":true,"promotions":false}'::jsonb;
