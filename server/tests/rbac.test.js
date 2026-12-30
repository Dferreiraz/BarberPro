require('./helpers/env')

const request = require('supertest')
const pool = require('../src/database/pool')
const app = require('../src/app')
const { authHeader } = require('./helpers/testUtils')

beforeEach(() => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] })
    vi.spyOn(pool, 'connect').mockRejectedValue(new Error('pool.connect não deveria ser chamado'))
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('RBAC e IDOR', () => {
    it('bloqueia barbeiro ao excluir usuário (403)', async () => {
        const response = await request(app)
            .delete('/users/99')
            .set('Authorization', authHeader('barber', 7))

        expect(response.status).toBe(403)
        expect(response.body.code).toBe('FORBIDDEN')
        expect(pool.query).not.toHaveBeenCalled()
    })

    it('permite admin excluir usuário sem histórico', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM appointments a')) return { rows: [] }
            if (sql.startsWith('DELETE FROM users')) return { rows: [{ id: 99 }] }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .delete('/users/99')
            .set('Authorization', authHeader('admin', 1))

        expect(response.status).toBe(200)
        expect(response.body.message).toMatch(/excluído com sucesso/i)
    })

    it('bloqueia barbeiro ao excluir serviço (403)', async () => {
        const response = await request(app)
            .delete('/services/5')
            .set('Authorization', authHeader('barber', 7))

        expect(response.status).toBe(403)
        expect(response.body.code).toBe('FORBIDDEN')
        expect(pool.query).not.toHaveBeenCalled()
    })

    it('permite admin excluir serviço sem agendamentos', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('SELECT * FROM services WHERE id')) return { rows: [{ id: 5, name: 'Corte' }] }
            if (sql.includes('SELECT 1 FROM appointments WHERE service_id')) return { rows: [] }
            if (sql.startsWith('DELETE FROM services')) return { rows: [{ id: 5 }] }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .delete('/services/5')
            .set('Authorization', authHeader('admin', 1))

        expect(response.status).toBe(200)
        expect(response.body.message).toMatch(/removido com sucesso/i)
    })

    it('bloqueia barbeiro ao alterar status de agendamento de outro barbeiro (403)', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM appointments a') && sql.includes('WHERE a.id = $1')) {
                return {
                    rows: [{
                        id: 10,
                        client_id: 5,
                        barber_id: 2,
                        barber_user_id: 99,
                        service_id: 3,
                        date: '2099-01-01',
                        time: '10:00',
                        status: 'pending_payment',
                        total_price: '45.00',
                        notes: null,
                        payment_method: null,
                        client_name: 'Cliente',
                        client_phone: null,
                        barber_name: 'Outro Barbeiro',
                        barber_phone: null,
                        service_name: 'Corte',
                        service_duration: 30,
                    }],
                }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .patch('/appointments/10/status')
            .set('Authorization', authHeader('barber', 7))
            .send({ status: 'confirmed', paymentMethod: 'pix' })

        expect(response.status).toBe(403)
        expect(response.body.code).toBe('FORBIDDEN')
        expect(pool.query).toHaveBeenCalledTimes(1)
    })

    it('permite admin alterar status de qualquer agendamento', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM appointments a') && sql.includes('WHERE a.id = $1')) {
                return {
                    rows: [{
                        id: 10,
                        client_id: 5,
                        barber_id: 2,
                        barber_user_id: 99,
                        service_id: 3,
                        date: '2099-01-01',
                        time: '10:00',
                        status: 'pending_payment',
                        total_price: '45.00',
                        notes: null,
                        payment_method: null,
                        client_name: 'Cliente',
                        client_phone: null,
                        barber_name: 'Outro Barbeiro',
                        barber_phone: null,
                        service_name: 'Corte',
                        service_duration: 30,
                    }],
                }
            }
            if (sql.startsWith('UPDATE appointments SET status = $1, payment_method = $2')) {
                return { rows: [{ id: 10, status: 'confirmed', payment_method: 'pix' }] }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .patch('/appointments/10/status')
            .set('Authorization', authHeader('admin', 1))
            .send({ status: 'confirmed', paymentMethod: 'pix' })

        expect(response.status).toBe(200)
        expect(response.body.data).toMatchObject({ id: 10, status: 'confirmed', payment_method: 'pix' })
    })

    it('bloqueia barbeiro ao editar a própria comissão (403)', async () => {
        pool.query.mockImplementation(async (sql) => {
            if (sql.includes('FROM barbers b') && sql.includes('JOIN users u')) {
                return {
                    rows: [{
                        barber_id: 1,
                        user_id: 7,
                        bio: 'Barbeiro',
                        commission_rate: '50.00',
                        is_available: true,
                        name: 'Barbeiro Teste',
                        email: 'barbeiro@example.com',
                        phone: '11999999999',
                    }],
                }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .put('/barbers/profile')
            .set('Authorization', authHeader('barber', 7))
            .send({ commission_rate: 80 })

        expect(response.status).toBe(403)
        expect(response.body.code).toBe('FORBIDDEN')
        expect(pool.query).toHaveBeenCalledTimes(1)
    })

    it('permite admin alterar comissão e retorno não contém password_hash', async () => {
        let barberUpdateParams
        pool.query.mockImplementation(async (sql, params) => {
            if (sql.includes('FROM barbers b') && sql.includes('JOIN users u')) {
                return {
                    rows: [{
                        barber_id: 1,
                        user_id: 7,
                        bio: 'Barbeiro',
                        commission_rate: '50.00',
                        is_available: true,
                        name: 'Barbeiro Teste',
                        email: 'barbeiro@example.com',
                        phone: '11999999999',
                    }],
                }
            }
            if (sql.includes('UPDATE barbers')) {
                barberUpdateParams = params
                return { rows: [{ id: 1, user_id: 7 }] }
            }
            if (sql.includes('UPDATE users')) {
                return {
                    rows: [{
                        id: 7,
                        name: 'Barbeiro Teste',
                        email: 'barbeiro@example.com',
                        phone: '11988887777',
                        role: 'barber',
                        avatar_url: null,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    }],
                }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })

        const response = await request(app)
            .put('/barbers/profile')
            .set('Authorization', authHeader('admin', 1))
            .send({ commission_rate: 75, bio: 'Novo bio', phone: '11988887777' })

        expect(response.status).toBe(200)
        expect(barberUpdateParams[1]).toBe(75)
        expect(response.body.data.phone).toBe('11988887777')
        expect(response.body.data.password_hash).toBeUndefined()
    })
})
