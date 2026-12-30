require('./helpers/env')

const request = require('supertest')
const pool = require('../src/database/pool')
const app = require('../src/app')
const { authHeader } = require('./helpers/testUtils')

beforeEach(() => {
    vi.spyOn(pool, 'query').mockRejectedValue(new Error('pool.query não deveria ser chamado'))
    vi.spyOn(pool, 'connect').mockRejectedValue(new Error('pool.connect não deveria ser chamado'))
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('Borda HTTP', () => {
    it('nega origem CORS não permitida com 403 (e não 500)', async () => {
        const response = await request(app)
            .get('/')
            .set('Origin', 'http://malicious.example')

        expect(response.status).toBe(403)
        expect(response.body.code).toBe('CORS_NOT_ALLOWED')
    })

    it('responde preflight OPTIONS para origem permitida', async () => {
        const response = await request(app)
            .options('/auth/login')
            .set('Origin', 'http://allowed.example')
            .set('Access-Control-Request-Method', 'POST')
            .set('Access-Control-Request-Headers', 'Content-Type,Authorization')

        expect(response.status).toBe(204)
        expect(response.headers['access-control-allow-origin']).toBe('http://allowed.example')
        expect(response.headers['access-control-allow-methods']).toContain('POST')
        expect(response.headers['access-control-allow-headers']).toContain('Content-Type')
    })

    it('retorna 400 para payload inválido', async () => {
        const response = await request(app)
            .post('/auth/login')
            .send({ email: 'email-invalido', password: '' })

        expect(response.status).toBe(400)
        expect(response.body.code).toBe('VALIDATION_ERROR')
        expect(Array.isArray(response.body.errors)).toBe(true)
        expect(response.body.errors.map((error) => error.field)).toEqual(
            expect.arrayContaining(['email', 'password'])
        )
    })

    it('retorna 400 para JSON malformado', async () => {
        const response = await request(app)
            .post('/auth/login')
            .set('Content-Type', 'application/json')
            .send('{"email":')

        expect(response.status).toBe(400)
        expect(response.body.code).toBe('INVALID_JSON')
    })

    it('retorna 400 para parâmetro de rota inválido', async () => {
        const response = await request(app)
            .delete('/services/abc')
            .set('Authorization', authHeader('admin', 1))

        expect(response.status).toBe(400)
        expect(response.body.code).toBe('VALIDATION_ERROR')
        expect(response.body.errors[0].field).toBe('id')
    })
})
