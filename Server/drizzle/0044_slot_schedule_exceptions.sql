CREATE TABLE IF NOT EXISTS slot_schedule_exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES slot_schedule_templates(id) ON DELETE CASCADE,
  slot_date date NOT NULL,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS slot_schedule_exceptions_template_date_idx
  ON slot_schedule_exceptions (template_id, slot_date);
