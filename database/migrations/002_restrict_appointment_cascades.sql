-- ============================================
-- BarberPro - Migration 002: restrict appointment cascades
-- Idempotent (safe to run multiple times)
-- ============================================

BEGIN;

ALTER TABLE appointments
    DROP CONSTRAINT IF EXISTS appointments_client_id_fkey,
    DROP CONSTRAINT IF EXISTS appointments_barber_id_fkey,
    DROP CONSTRAINT IF EXISTS appointments_service_id_fkey;

ALTER TABLE appointments
    ADD CONSTRAINT appointments_client_id_fkey
        FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE RESTRICT,
    ADD CONSTRAINT appointments_barber_id_fkey
        FOREIGN KEY (barber_id) REFERENCES barbers(id) ON DELETE RESTRICT,
    ADD CONSTRAINT appointments_service_id_fkey
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT;

COMMIT;
