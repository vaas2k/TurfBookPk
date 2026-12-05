CREATE OR REPLACE FUNCTION reject_deleted_player_insert() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE id = NEW.player_id AND deleted_at IS NOT NULL) THEN
    RAISE EXCEPTION 'deleted account cannot create bookings or payments' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_reject_deleted_player BEFORE INSERT ON bookings
  FOR EACH ROW EXECUTE FUNCTION reject_deleted_player_insert();
CREATE TRIGGER booking_orders_reject_deleted_player BEFORE INSERT ON booking_orders
  FOR EACH ROW EXECUTE FUNCTION reject_deleted_player_insert();
CREATE TRIGGER payment_attempts_reject_deleted_player BEFORE INSERT ON payment_attempts
  FOR EACH ROW EXECUTE FUNCTION reject_deleted_player_insert();
