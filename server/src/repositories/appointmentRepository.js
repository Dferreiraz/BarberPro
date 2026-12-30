const pool = require('../database/pool')
const { timeToMinutes } = require('../utils/timezone')

const appointmentSelect = `
    SELECT a.id, a.client_id, a.barber_id, a.service_id,
        a.date::text AS date, TO_CHAR(a.time, 'HH24:MI') AS time,
        a.status, a.total_price, a.payment_method, a.notes,
        u.name AS client_name, b_user.name AS barber_name, s.name AS service_name
    FROM appointments a
    JOIN users u ON a.client_id = u.id
    JOIN barbers b ON a.barber_id = b.id
    JOIN users b_user ON b.user_id = b_user.id
    JOIN services s ON a.service_id = s.id
`

const appointmentRepository = {
    // Trava a linha do barbeiro até o fim da transação, serializando reservas
    // concorrentes da mesma agenda.
    findBarberForUpdate: async (barberId, db = pool) => {
        const query = `
            SELECT id, user_id, is_available
            FROM barbers
            WHERE id = $1
            FOR UPDATE
        `
        const { rows } = await db.query(query, [barberId])
        return rows[0]
    },

    // Considera a duração do serviço de cada agendamento existente para detectar
    // sobreposição de intervalos [início, início + duração) no mesmo barbeiro.
    checkAvailability: async (
        barberId,
        date,
        time,
        durationMinutes = 30,
        excludeAppointmentId = null,
        db = pool
    ) => {
        const startMinutes = timeToMinutes(time)
        if (startMinutes === null) {
            throw new Error('Horário inválido para checagem de disponibilidade')
        }

        const parsedDuration = Number(durationMinutes)
        const duration =
            Number.isFinite(parsedDuration) && parsedDuration > 0
                ? Math.round(parsedDuration)
                : 30

        const query = `
            SELECT a.id
            FROM appointments a
            JOIN services s ON s.id = a.service_id
            WHERE a.barber_id = $1
              AND a.date = $2
              AND a.status <> 'cancelled'
              AND ($3::int IS NULL OR a.id <> $3)
              AND (EXTRACT(EPOCH FROM a.time) / 60) < ($4::int + $5::int)
              AND ((EXTRACT(EPOCH FROM a.time) / 60) + s.duration_minutes) > $4::int
            LIMIT 1
        `
        const { rows } = await db.query(query, [
            barberId,
            date,
            excludeAppointmentId ?? null,
            startMinutes,
            duration,
        ])
        return rows.length > 0
    },

    create: async (appointmentData, db = pool) => {
        const query = `
            INSERT INTO appointments (client_id, barber_id, service_id, date, time, total_price, notes)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, client_id, barber_id, service_id, date, time, status, total_price, notes, created_at
        `
        const { rows } = await db.query(query, [
            appointmentData.clientId,
            appointmentData.barberId,
            appointmentData.serviceId,
            appointmentData.date,
            appointmentData.time,
            appointmentData.totalPrice,
            appointmentData.notes || null
        ])
        return rows[0]
    },

    findByIdWithDetails: async (id, db = pool) => {
        const query = `
            SELECT a.id, a.client_id, a.barber_id, a.service_id,
                a.date::text AS date, TO_CHAR(a.time, 'HH24:MI') AS time,
                a.status, a.total_price, a.notes, a.payment_method,
                u.name AS client_name, u.phone AS client_phone,
                b.user_id AS barber_user_id,
                b_user.name AS barber_name, b_user.phone AS barber_phone,
                s.name AS service_name, s.duration_minutes AS service_duration
            FROM appointments a
            JOIN users u ON a.client_id = u.id
            JOIN barbers b ON a.barber_id = b.id
            JOIN users b_user ON b.user_id = b_user.id
            JOIN services s ON a.service_id = s.id
            WHERE a.id = $1
        `
        const { rows } = await db.query(query, [id])
        return rows[0]
    },

    findAll: async () => {
        const { rows } = await pool.query(`${appointmentSelect} ORDER BY a.date DESC, a.time DESC`)
        return rows
    },

    findByClientId: async (clientId) => {
        const { rows } = await pool.query(
            `${appointmentSelect} WHERE a.client_id = $1 ORDER BY a.date DESC, a.time DESC`,
            [clientId]
        )
        return rows
    },

    findByBarberUserId: async (barberUserId) => {
        const { rows } = await pool.query(
            `${appointmentSelect} WHERE b.user_id = $1 ORDER BY a.date DESC, a.time DESC`,
            [barberUserId]
        )
        return rows
    },

    updateStatus: async (id, status, paymentMethod = null) => {
        let query = 'UPDATE appointments SET status = $1, updated_at = CURRENT_TIMESTAMP'
        let params = [status, id]

        if (paymentMethod && (status === 'confirmed' || status === 'completed')) {
            query = 'UPDATE appointments SET status = $1, payment_method = $2, updated_at = CURRENT_TIMESTAMP'
            params = [status, paymentMethod, id]
        }

        query += ' WHERE id = $' + params.length + ' RETURNING *'
        const { rows } = await pool.query(query, params)
        return rows[0]
    },

    cancel: async (id) => {
        const query = `
            UPDATE appointments 
            SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND status NOT IN ('completed', 'cancelled')
            RETURNING *
        `
        const { rows } = await pool.query(query, [id])
        return rows[0]
    },

    update: async (id, appointmentData, db = pool) => {
        const query = `
            UPDATE appointments 
            SET date = $1, time = $2, notes = $3, updated_at = CURRENT_TIMESTAMP
            WHERE id = $4 AND status NOT IN ('completed', 'cancelled')
            RETURNING *
        `
        const { rows } = await db.query(query, [
            appointmentData.date,
            appointmentData.time,
            appointmentData.notes || null,
            id
        ])
        return rows[0]
    }
}

module.exports = appointmentRepository
