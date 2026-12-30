const { z } = require('zod')

const idParamSchema = z.object({
    id: z.coerce
        .number({ error: 'ID inválido' })
        .int('ID deve ser um número inteiro')
        .positive('ID deve ser positivo'),
})

module.exports = { idParamSchema }
