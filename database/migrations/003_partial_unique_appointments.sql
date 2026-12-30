-- ============================================
-- BarberPro - Migration 003: partial unique active appointment slots
-- Idempotent (safe to run multiple times)
-- ============================================

BEGIN;

ALTER TABLE appointments
    DROP CONSTRAINT IF EXISTS appointments_barber_id_date_time_key;

DROP INDEX IF EXISTS appointments_barber_id_date_time_key;

CREATE UNIQUE INDEX IF NOT EXISTS appointments_unique_active_slot
    ON appointments(barber_id, date, time)
    WHERE status <> 'cancelled';

COMMIT;
