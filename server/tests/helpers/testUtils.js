require('./env')

const jwt = require('jsonwebtoken')

const authHeader = (role, id = 1) => {
    const token = jwt.sign(
        { id, role },
        process.env.JWT_SECRET,
        { expiresIn: '1h', algorithm: 'HS256' }
    )
    return `Bearer ${token}`
}

const createFakeClient = (handler) => ({
    query: vi.fn(async (sql, params) => {
        if (typeof handler === 'function') {
            return handler(sql, params)
        }
        return { rows: [] }
    }),
    release: vi.fn(),
})

module.exports = { authHeader, createFakeClient }
