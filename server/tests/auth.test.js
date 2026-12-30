require('./helpers/env')

const request = require('supertest')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const pool = require('../src/database/pool')
const app = require('../src/app')
const { createFakeClient } = require('./helpers/testUtils')

const PASSWORD_HASH = bcrypt.hashSync('secret123', 4)
const baseUser = {
    id: 7,
    name: 'Cliente Teste',
    email: 'cliente@example.com',
    password_hash: PASSWORD_HASH,
    role: 'client',
    phone: null,
}
const GENERIC_RESET_MESSAGE = 'Se este e-mail estiver cadastrado, você receberá as instruções para redefinir a senha.'

beforeEach(() => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] })
    vi.spyOn(pool, 'connect').mockRejectedValue(new Error('pool.connect não deveria ser chamado'))
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('Autenticação', () => {
    it('faz login com sucesso e não expõe password_hash', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM users WHERE email')) return { rows: [baseUser] }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .post('/auth/login')
            .send({ email: baseUser.email, password: 'secret123' })

        expect(response.status).toBe(200)
        expect(response.body.user.token).toEqual(expect.any(String))
        expect(response.body.user.user).toMatchObject({ id: 7, role: 'client' })
        expect(response.body.user.user.password_hash).toBeUndefined()
    })

    it('retorna 401 para credenciais inválidas (senha errada ou e-mail inexistente)', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM users WHERE email')) return { rows: [baseUser] }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const wrongPassword = await request(app)
            .post('/auth/login')
            .send({ email: baseUser.email, password: 'senha-errada' })

        expect(wrongPassword.status).toBe(401)
        expect(wrongPassword.body.code).toBe('INVALID_CREDENTIALS')

        pool.query.mockResolvedValue({ rows: [] })

        const unknownEmail = await request(app)
            .post('/auth/login')
            .send({ email: 'inexistente@example.com', password: 'secret123' })

        expect(unknownEmail.status).toBe(401)
        expect(unknownEmail.body.code).toBe('INVALID_CREDENTIALS')
    })

    it('força role client no registro público mesmo quando o body envia admin', async () => {
        let insertedParams
        const client = createFakeClient(async (sql, params) => {
            if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] }
            if (sql.includes('FROM users WHERE email')) return { rows: [] }
            if (sql.includes('INSERT INTO users')) {
                insertedParams = params
                return {
                    rows: [{
                        id: 21,
                        name: params[0],
                        email: params[1],
                        role: params[3],
                        phone: params[4],
                        created_at: new Date().toISOString(),
                    }],
                }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })
        pool.connect.mockResolvedValue(client)

        const response = await request(app)
            .post('/auth/register')
            .send({
                name: 'Novo Cliente',
                email: 'novo@example.com',
                password: 'secret123',
                phone: '11999999999',
                role: 'admin',
            })

        expect(response.status).toBe(201)
        expect(insertedParams[3]).toBe('client')
        expect(response.body.user.user.role).toBe('client')
        expect(response.body.user.user.password_hash).toBeUndefined()
        expect(client.query).toHaveBeenCalledWith('COMMIT')
        expect(client.release).toHaveBeenCalled()
    })

    it('rejeita token ausente, expirado e inválido com 401', async () => {
        const missing = await request(app).get('/auth/me')
        expect(missing.status).toBe(401)
        expect(missing.body.code).toBe('TOKEN_MISSING')

        const expiredToken = jwt.sign(
            { id: 7, role: 'client' },
            process.env.JWT_SECRET,
            { expiresIn: -60, algorithm: 'HS256' }
        )
        const expired = await request(app)
            .get('/auth/me')
            .set('Authorization', `Bearer ${expiredToken}`)
        expect(expired.status).toBe(401)
        expect(expired.body.code).toBe('TOKEN_EXPIRED')

        const invalidToken = jwt.sign(
            { id: 7, role: 'client' },
            'wrong-secret-with-at-least-32-characters-000',
            { expiresIn: '1h', algorithm: 'HS256' }
        )
        const invalid = await request(app)
            .get('/auth/me')
            .set('Authorization', `Bearer ${invalidToken}`)
        expect(invalid.status).toBe(401)
        expect(invalid.body.code).toBe('INVALID_TOKEN')
    })

    it('aceita token válido em rota protegida', async () => {
        const token = jwt.sign(
            { id: 7, role: 'client' },
            process.env.JWT_SECRET,
            { expiresIn: '1h', algorithm: 'HS256' }
        )

        const response = await request(app)
            .get('/auth/me')
            .set('Authorization', `Bearer ${token}`)

        expect(response.status).toBe(200)
        expect(response.body.userId).toBe(7)
    })

    it('forgot-password não vaza token na resposta e persiste apenas o hash', async () => {
        let updateCall
        pool.query.mockImplementation(async (sql, params) => {
            if (sql.includes('FROM users WHERE email')) return { rows: [{ id: 7, email: baseUser.email }] }
            if (sql.startsWith('UPDATE users SET reset_token')) {
                updateCall = { sql, params }
                return { rows: [] }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .post('/auth/forgot-password')
            .send({ email: baseUser.email })

        expect(response.status).toBe(200)
        expect(response.body).toEqual({ message: GENERIC_RESET_MESSAGE })
        expect(response.body.token).toBeUndefined()
        expect(JSON.stringify(response.body)).not.toMatch(/[a-f0-9]{64}/)
        expect(updateCall.params[0]).toMatch(/^[a-f0-9]{64}$/)
        expect(updateCall.params[1]).toBeInstanceOf(Date)
        expect(updateCall.params[2]).toBe(7)
    })

    it('forgot-password mantém resposta genérica para e-mail inexistente', async () => {
        pool.query.mockResolvedValue({ rows: [] })

        const response = await request(app)
            .post('/auth/forgot-password')
            .send({ email: 'naoexiste@example.com' })

        expect(response.status).toBe(200)
        expect(response.body).toEqual({ message: GENERIC_RESET_MESSAGE })
        expect(pool.query).toHaveBeenCalledTimes(1)
    })
})
