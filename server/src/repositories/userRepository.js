const pool = require('../database/pool')

const userRepository = {
    findByEmail: async (email, db = pool) => {
        const query = 'SELECT * FROM users WHERE email = $1'
        const { rows } = await db.query(query, [email])
        return rows[0]
    },

    create: async (userData, db = pool) => {
        const query = `
            INSERT INTO users (name, email, password_hash, role, phone)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, name, email, role, phone, created_at
        `
        const { rows } = await db.query(query, [
            userData.name,
            userData.email,
            userData.passwordHash,
            userData.role || 'client',
            userData.phone || null
        ])
        return rows[0]
    },

    findAll: async () => {
        const query = 'SELECT id, name, email, phone, role, created_at FROM users ORDER BY name'
        const { rows } = await pool.query(query)
        return rows
    },

    findBarbers: async ({ includeContact = false } = {}) => {
        const contactColumns = includeContact ? ', u.email, u.phone' : ''
        const query = `
            SELECT
                u.id, u.name, u.avatar_url, u.role, b.bio
                ${contactColumns}
            FROM users u
            LEFT JOIN barbers b ON b.user_id = u.id
            WHERE u.role = 'barber'
            ORDER BY u.name
        `
        const { rows } = await pool.query(query)
        return rows
    },

    delete: async (id) => {
        const query = 'DELETE FROM users WHERE id = $1 RETURNING id'
        const { rows } = await pool.query(query, [id])
        return rows[0]
    },

    updateResetToken: async (userId, tokenHash, expires) => {
        const query = 'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE id = $3'
        await pool.query(query, [tokenHash, expires, userId])
    },

    findByResetToken: async (tokenHash) => {
        const query = 'SELECT * FROM users WHERE reset_token = $1'
        const { rows } = await pool.query(query, [tokenHash])
        return rows[0]
    },

    updatePassword: async (userId, newPasswordHash, tokenHash) => {
        const query = `
            UPDATE users
            SET password_hash = $1,
                reset_token = NULL,
                reset_token_expires = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
              AND reset_token = $3
              AND reset_token_expires > NOW()
            RETURNING id
        `
        const { rows } = await pool.query(query, [newPasswordHash, userId, tokenHash])
        return rows[0]
    }
}

module.exports = userRepository