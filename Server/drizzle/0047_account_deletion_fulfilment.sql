ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE account_deletion_requests ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES users(id);
ALTER TABLE account_deletion_requests ADD COLUMN IF NOT EXISTS blocked_reason text;
