ALTER TABLE "push_tokens" ADD COLUMN IF NOT EXISTS "session_id" uuid REFERENCES "refresh_sessions"("id") ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS "push_tokens_session_id_idx" ON "push_tokens" ("session_id");
