const { z } = require('zod')
const { phoneSchema } = require('./clientValidator')

const updateBarberProfileSchema = z.object({
    bio: z
        .string({ error: 'Bio inválida' })
        .trim()
        .max(500, 'Bio deve ter no máximo 500 caracteres')
        .optional()
        .nullable(),
    phone: phoneSchema,
    commission_rate: z.coerce
        .number({ error: 'Taxa de comissão inválida' })
        .min(0, 'Taxa de comissão deve estar entre 0 e 100')
        .max(100, 'Taxa de comissão deve estar entre 0 e 100')
        .optional(),
})

module.exports = { updateBarberProfileSchema }
