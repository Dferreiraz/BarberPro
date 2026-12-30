require('./helpers/env')

const request = require('supertest')
const pool = require('../src/database/pool')
const app = require('../src/app')
const { authHeader, createFakeClient } = require('./helpers/testUtils')
const { getSaoPauloNow } = require('../src/utils/timezone')

const futureDate = getSaoPauloNow(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)).date

const appointmentRow = {
    id: 10,
    client_id: 5,
    barber_id: 1,
    barber_user_id: 2,
    service_id: 3,
    date: futureDate,
    time: '10:00',
    status: 'pending_payment',
    total_price: '45.00',
    notes: 'antigo',
    payment_method: null,
    client_name: 'Cliente Teste',
    client_phone: null,
    barber_name: 'Barbeiro Teste',
    barber_phone: null,
    service_name: 'Corte',
    service_duration: 30,
}

beforeEach(() => {
    vi.spyOn(pool, 'query').mockRejectedValue(new Error('pool.query não deveria ser chamado'))
    vi.spyOn(pool, 'connect').mockRejectedValue(new Error('pool.connect não configurado'))
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('Agendamentos', () => {
    it('retorna 409 quando o horário está ocupado por sobreposição', async () => {
        const client = createFakeClient(async (sql) => {
            if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] }
            if (sql.includes('FROM barbers') && sql.includes('FOR UPDATE')) {
                return { rows: [{ id: 1, user_id: 2, is_available: true }] }
            }
            if (sql.includes('SELECT * FROM services WHERE id')) {
                return { rows: [{ id: 3, price: '45.00', duration_minutes: 30, is_active: true }] }
            }
            if (sql.includes('EXTRACT(EPOCH FROM a.time)')) {
                return { rows: [{ id: 99 }] }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })
        pool.connect.mockResolvedValue(client)

        const response = await request(app)
            .post('/appointments')
            .set('Authorization', authHeader('client', 5))
            .send({
                barberId: 1,
                serviceId: 3,
                date: futureDate,
                time: '10:00',
                totalPrice: 1,
                notes: 'Teste de conflito',
            })

        expect(response.status).toBe(409)
        expect(response.body.code).toBe('APPOINTMENT_CONFLICT')
        expect(client.query).toHaveBeenCalledWith('ROLLBACK')
        expect(client.release).toHaveBeenCalled()
    })

    it('rejeita agendamento em data passada com 400', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Authorization', authHeader('client', 5))
            .send({
                barberId: 1,
                serviceId: 3,
                date: '2020-01-01',
                time: '10:00',
            })

        expect(response.status).toBe(400)
        expect(response.body.code).toBe('APPOINTMENT_IN_PAST')
        expect(pool.connect).not.toHaveBeenCalled()
    })

    it('permite editar apenas notes sem checar conflito contra o próprio agendamento', async () => {
        let availabilityChecked = false
        let updateParams
        const client = createFakeClient(async (sql, params) => {
            if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] }
            if (sql.includes('FROM appointments a') && sql.includes('WHERE a.id = $1')) {
                return { rows: [appointmentRow] }
            }
            if (sql.includes('EXTRACT(EPOCH FROM a.time)')) {
                availabilityChecked = true
                return { rows: [{ id: 11 }] }
            }
            if (sql.includes('UPDATE appointments') && sql.includes('SET date = $1')) {
                updateParams = params
                return { rows: [{ ...appointmentRow, notes: params[2] }] }
            }
            throw new Error(`Query inesperada: ${sql}`)
        })
        pool.connect.mockResolvedValue(client)

        const response = await request(app)
            .put('/appointments/10')
            .set('Authorization', authHeader('client', 5))
            .send({ notes: 'Nova observação' })

        expect(response.status).toBe(200)
        expect(response.body.data.notes).toBe('Nova observação')
        expect(availabilityChecked).toBe(false)
        expect(updateParams[0]).toBe(futureDate)
        expect(updateParams[1]).toBe('10:00')
        expect(updateParams[2]).toBe('Nova observação')
    })
})
