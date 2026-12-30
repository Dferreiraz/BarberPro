const pool = require('../database/pool')

const financialRepository = {
    // Busca faturamento e comissões dos últimos 30 dias, agrupado por dia.
    // Quando barberUserId é informado, considera apenas a agenda do barbeiro.
    getDailyRevenueAndCommissions: async (barberUserId = null) => {
        const query = `
            SELECT 
                TO_CHAR(a.date, 'YYYY-MM-DD') as day,
                SUM(a.total_price) as total_revenue,
                SUM(a.total_price * (b.commission_rate / 100.0)) as total_commission,
                COUNT(a.id) as total_appointments
            FROM appointments a
            JOIN barbers b ON a.barber_id = b.id
            WHERE a.status IN ('confirmed', 'completed')
              AND a.date >= ((CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date - INTERVAL '30 days')
              AND ($1::int IS NULL OR b.user_id = $1)
            GROUP BY a.date
            ORDER BY a.date ASC
        `
        const { rows } = await pool.query(query, [barberUserId])
        return rows
    },

    // Busca faturamento total por método de pagamento no mês atual.
    getRevenueByPaymentMethod: async (barberUserId = null) => {
        const query = `
            SELECT 
                COALESCE(a.payment_method, 'não informado') as payment_method,
                SUM(a.total_price) as total_amount,
                COUNT(a.id) as count
            FROM appointments a
            JOIN barbers b ON a.barber_id = b.id
            WHERE a.status IN ('confirmed', 'completed')
              AND DATE_TRUNC('month', a.date) = DATE_TRUNC('month', (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date)
              AND ($1::int IS NULL OR b.user_id = $1)
            GROUP BY a.payment_method
            ORDER BY total_amount DESC
        `
        const { rows } = await pool.query(query, [barberUserId])
        return rows
    },

    // Busca comissão individual por barbeiro no mês atual.
    getBarberCommissionsCurrentMonth: async (barberUserId = null) => {
        const query = `
            SELECT 
                u.name as barber_name,
                b.commission_rate,
                COUNT(a.id) as total_appointments,
                SUM(a.total_price) as total_revenue_generated,
                SUM(a.total_price * (b.commission_rate / 100.0)) as total_commission_earned
            FROM appointments a
            JOIN barbers b ON a.barber_id = b.id
            JOIN users u ON b.user_id = u.id
            WHERE a.status IN ('confirmed', 'completed')
              AND DATE_TRUNC('month', a.date) = DATE_TRUNC('month', (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date)
              AND ($1::int IS NULL OR b.user_id = $1)
            GROUP BY u.name, b.commission_rate
            ORDER BY total_commission_earned DESC
        `
        const { rows } = await pool.query(query, [barberUserId])
        return rows
    }
}

module.exports = financialRepository
