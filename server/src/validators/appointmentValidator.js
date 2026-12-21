const { z } = require('zod')

const dateSchema = z
    .string({ error: 'Data é obrigatória' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD')

const timeSchema = z
    .string({ error: 'Horário é obrigatório' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Horário deve estar no formato HH:mm')

// Campos reais enviados pelo frontend: barberId, serviceId, date, time e notes.
// `client_id` e `totalPrice` são descartados: o cliente vem do token e o preço
// é calculado no servidor a partir da tabela services.
const createAppointmentSchema = z.object({
    barberId: z.coerce
        .number({ error: 'barberId é obrigatório' })
        .int('barberId deve ser um número inteiro')
        .positive('barberId deve ser positivo'),
    serviceId: z.coerce
        .number({ error: 'serviceId é obrigatório' })
        .int('serviceId deve ser um número inteiro')
        .positive('serviceId deve ser positivo'),
    date: dateSchema,
    time: timeSchema,
    notes: z
        .string({ error: 'Observações inválidas' })
        .trim()
        .max(500, 'Observações devem ter no máximo 500 caracteres')
        .optional()
        .nullable(),
})

module.exports = { createAppointmentSchema }
