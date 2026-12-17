-- Four allowed slots plus the unique key enforce the daily limit even under concurrency.
-- A trigger is used because a CHECK constraint should not depend on the current date.
CREATE FUNCTION enforce_reading_date() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.reading_date > (now() AT TIME ZONE COALESCE(NULLIF(current_setting('app.time_zone', true), ''), 'Asia/Kolkata'))::date THEN
    RAISE EXCEPTION 'Reading date cannot be in the future' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER glucose_readings_date_guard
BEFORE INSERT OR UPDATE OF reading_date ON glucose_readings
FOR EACH ROW EXECUTE FUNCTION enforce_reading_date();
