-- ============================================
-- BarberPro - Seed de DEMONSTRAÇÃO
-- Dados 100% fictícios: e-mails @barberpro.test
-- Nenhuma PII real. Senhas de demonstração:
--   barbeiros: barber123
--   clientes:  cliente123
--
-- Idempotente:
--   - usuários: ON CONFLICT (email) DO NOTHING
--   - barbeiros/serviços/barber_services: NOT EXISTS / ON CONFLICT
--   - agendamentos demo: DELETE + INSERT (só dos usuários demo)
--
-- Uso:
--   psql "$DATABASE_URL" -f database/seed.sql
-- ============================================

BEGIN;

-- ============================================
-- 1. Remove apenas agendamentos dos usuários demo
-- ============================================
DELETE FROM appointments
WHERE client_id IN (
    SELECT id FROM users WHERE email IN (
        'carlos@barberpro.test',
        'rafael@barberpro.test',
        'ana.souza@barberpro.test',
        'bruno.lima@barberpro.test',
        'camila.rocha@barberpro.test',
        'diego.alves@barberpro.test',
        'eduarda.mendes@barberpro.test',
        'felipe.costa@barberpro.test',
        'gabriela.nunes@barberpro.test',
        'henrique.martins@barberpro.test'
    )
)
OR barber_id IN (
    SELECT b.id
    FROM barbers b
    JOIN users u ON u.id = b.user_id
    WHERE u.email IN ('carlos@barberpro.test', 'rafael@barberpro.test')
);

-- ============================================
-- 2. Usuários demo (2 barbeiros + 8 clientes)
-- ============================================
INSERT INTO users (name, email, password_hash, phone, role) VALUES
    ('Carlos Silva',      'carlos@barberpro.test',          '$2b$10$KjIBRKp9n.ZjU5Yqh6dRPev/q4IEa5dAdgRHiAfLAnii7bVzq08Bi', '5511988880001', 'barber'),
    ('Rafael Oliveira',   'rafael@barberpro.test',          '$2b$10$KjIBRKp9n.ZjU5Yqh6dRPev/q4IEa5dAdgRHiAfLAnii7bVzq08Bi', '5511988880002', 'barber'),
    ('Ana Souza',         'ana.souza@barberpro.test',       '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990001', 'client'),
    ('Bruno Lima',        'bruno.lima@barberpro.test',      '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990002', 'client'),
    ('Camila Rocha',      'camila.rocha@barberpro.test',    '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990003', 'client'),
    ('Diego Alves',       'diego.alves@barberpro.test',     '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990004', 'client'),
    ('Eduarda Mendes',    'eduarda.mendes@barberpro.test',  '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990005', 'client'),
    ('Felipe Costa',      'felipe.costa@barberpro.test',    '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990006', 'client'),
    ('Gabriela Nunes',    'gabriela.nunes@barberpro.test',  '$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990007', 'client'),
    ('Henrique Martins',  'henrique.martins@barberpro.test','$2b$10$oJKNlOVMPAMoP2Jgddl/Xe3/o5U1bv8iS9fiPXMNCgh5P8N8oCGVe', '5511999990008', 'client')
ON CONFLICT (email) DO NOTHING;

-- ============================================
-- 3. Perfis de barbeiro
-- ============================================
INSERT INTO barbers (user_id, bio, commission_rate, is_available)
SELECT u.id, 'Especialista em cortes clássicos, degradê e barba.', 50.00, true
FROM users u
WHERE u.email = 'carlos@barberpro.test'
  AND NOT EXISTS (SELECT 1 FROM barbers b WHERE b.user_id = u.id);

INSERT INTO barbers (user_id, bio, commission_rate, is_available)
SELECT u.id, 'Barbeiro moderno, focado em visagismo e acabamento.', 40.00, true
FROM users u
WHERE u.email = 'rafael@barberpro.test'
  AND NOT EXISTS (SELECT 1 FROM barbers b WHERE b.user_id = u.id);

-- ============================================
-- 4. Serviços (reaproveita os existentes pelo nome)
-- ============================================
INSERT INTO services (name, description, price, duration_minutes)
SELECT 'Corte Masculino', 'Corte na tesoura ou máquina, com acabamento e finalização.', 35.00, 30
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Corte Masculino');

INSERT INTO services (name, description, price, duration_minutes)
SELECT 'Barba', 'Modelagem, alinhamento e hidratação da barba.', 25.00, 20
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Barba');

INSERT INTO services (name, description, price, duration_minutes)
SELECT 'Corte + Barba', 'Combo completo de corte e barba com finalização.', 50.00, 50
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Corte + Barba');

UPDATE services SET description = 'Corte na tesoura ou máquina, com acabamento e finalização.'
WHERE name = 'Corte Masculino' AND (description IS NULL OR description = '');

UPDATE services SET description = 'Modelagem, alinhamento e hidratação da barba.'
WHERE name = 'Barba' AND (description IS NULL OR description = '');

UPDATE services SET description = 'Combo completo de corte e barba com finalização.'
WHERE name = 'Corte + Barba' AND (description IS NULL OR description = '');

-- ============================================
-- 5. Serviços oferecidos pelos barbeiros demo
-- ============================================
INSERT INTO barber_services (barber_id, service_id)
SELECT b.id, s.id
FROM barbers b
JOIN users u ON u.id = b.user_id
JOIN services s ON s.name IN ('Corte Masculino', 'Barba', 'Corte + Barba')
WHERE u.email IN ('carlos@barberpro.test', 'rafael@barberpro.test')
ON CONFLICT (barber_id, service_id) DO NOTHING;

-- ============================================
-- 6. Agendamentos demo (Dez/2026)
-- ============================================
WITH demo_appointments (client_email, barber_email, service_name, appt_date, appt_time, status, payment_method, notes) AS (
    VALUES
        ('bruno.lima@barberpro.test',     'carlos@barberpro.test', 'Corte Masculino', '2026-12-01', '09:00', 'completed',      'pix',    'Degradê baixo'),
        ('bruno.lima@barberpro.test',     'rafael@barberpro.test', 'Corte + Barba',   '2026-12-02', '10:30', 'completed',      'credit', NULL),
        ('diego.alves@barberpro.test',    'carlos@barberpro.test', 'Barba',           '2026-12-04', '14:00', 'completed',      'cash',   'Barba curta'),
        ('diego.alves@barberpro.test',    'rafael@barberpro.test', 'Corte Masculino', '2026-12-05', '11:00', 'cancelled',      NULL,     'Cliente cancelou'),
        ('felipe.costa@barberpro.test',   'carlos@barberpro.test', 'Corte + Barba',   '2026-12-08', '16:00', 'completed',      'debit',  NULL),
        ('felipe.costa@barberpro.test',   'rafael@barberpro.test', 'Corte Masculino', '2026-12-09', '09:30', 'confirmed',      'pix',    NULL),
        ('henrique.martins@barberpro.test','carlos@barberpro.test', 'Barba',           '2026-12-11', '13:00', 'completed',      'pix',    NULL),
        ('henrique.martins@barberpro.test','rafael@barberpro.test','Corte + Barba',   '2026-12-12', '15:30', 'completed',      'credit', 'Primeiro atendimento'),
        ('bruno.lima@barberpro.test',     'carlos@barberpro.test', 'Corte Masculino', '2026-12-15', '10:00', 'completed',      'cash',   NULL),
        ('bruno.lima@barberpro.test',     'rafael@barberpro.test', 'Barba',           '2026-12-16', '11:30', 'cancelled',      NULL,     NULL),
        ('diego.alves@barberpro.test',    'carlos@barberpro.test', 'Corte + Barba',   '2026-12-17', '14:30', 'confirmed',      'debit',  NULL),
        ('diego.alves@barberpro.test',    'rafael@barberpro.test', 'Corte Masculino', '2026-12-18', '09:00', 'completed',      'pix',    NULL),
        ('felipe.costa@barberpro.test',   'carlos@barberpro.test', 'Barba',           '2026-12-19', '16:30', 'confirmed',      'cash',   NULL),
        ('felipe.costa@barberpro.test',   'rafael@barberpro.test', 'Corte + Barba',   '2026-12-20', '10:00', 'completed',      'credit', NULL),
        ('henrique.martins@barberpro.test','carlos@barberpro.test', 'Corte Masculino', '2026-12-21', '09:30', 'confirmed',      'pix',    'Hoje'),
        ('henrique.martins@barberpro.test','rafael@barberpro.test','Barba',           '2026-12-21', '11:00', 'pending_payment', NULL,    'Hoje'),
        ('bruno.lima@barberpro.test',     'carlos@barberpro.test', 'Corte + Barba',   '2026-12-22', '14:00', 'pending_payment', NULL,    NULL),
        ('bruno.lima@barberpro.test',     'rafael@barberpro.test', 'Corte Masculino', '2026-12-23', '15:30', 'confirmed',      'debit',  NULL),
        ('diego.alves@barberpro.test',    'carlos@barberpro.test', 'Barba',           '2026-12-27', '10:30', 'confirmed',      'pix',    NULL),
        ('diego.alves@barberpro.test',    'rafael@barberpro.test', 'Corte + Barba',   '2026-12-28', '13:30', 'pending_payment', NULL,    NULL)
)
INSERT INTO appointments (client_id, barber_id, service_id, date, time, status, total_price, payment_method, notes)
SELECT
    c.id,
    b.id,
    s.id,
    d.appt_date::date,
    d.appt_time::time,
    d.status,
    s.price,
    d.payment_method,
    d.notes
FROM demo_appointments d
JOIN users c ON c.email = d.client_email
JOIN users bu ON bu.email = d.barber_email
JOIN barbers b ON b.user_id = bu.id
JOIN services s ON s.name = d.service_name
ON CONFLICT (barber_id, date, time) DO NOTHING;

COMMIT;
