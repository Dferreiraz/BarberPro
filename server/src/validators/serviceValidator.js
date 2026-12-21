const { z } = require('zod')

// O frontend envia `duration_minutes` (nome real da coluna no schema).
const createServiceSchema = z.object({
    name: z
        .string({ error: 'Nome é obrigatório' })
        .trim()
        .min(3, 'Nome deve ter no mínimo 3 caracteres')
        .max(100, 'Nome deve ter no máximo 100 caracteres'),
    description: z
        .string({ error: 'Descrição inválida' })
        .trim()
        .max(500, 'Descrição deve ter no máximo 500 caracteres')
        .optional()
        .nullable(),
    price: z.coerce
        .number({ error: 'Preço é obrigatório' })
        .nonnegative('Preço não pode ser negativo'),
    duration_minutes: z.coerce
        .number({ error: 'Duração é obrigatória' })
        .int('Duração deve ser um número inteiro')
        .positive('Duração deve ser maior que zero'),
})

// O formulário de edição envia todos os campos, então o update reutiliza o schema.
const updateServiceSchema = createServiceSchema

module.exports = { createServiceSchema, updateServiceSchema }
