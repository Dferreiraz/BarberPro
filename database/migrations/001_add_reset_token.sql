-- ============================================
-- BarberPro - Migration 001: password reset columns
-- Idempotent (safe to run multiple times)
-- ============================================

BEGIN;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS reset_token TEXT,
    ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMPTZ;

COMMIT;
