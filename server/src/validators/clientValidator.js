const { z } = require('zod')

const emailSchema = z
    .string({ error: 'E-mail é obrigatório' })
    .trim()
    .pipe(z.email('Formato de e-mail inválido'))

const phoneSchema = z
    .string({ error: 'Telefone inválido' })
    .trim()
    .max(20, 'Telefone deve ter no máximo 20 caracteres')
    .regex(/^[0-9+\-()\s]*$/, 'Telefone inválido')
    .optional()
    .nullable()

// Dados básicos de um cliente. Também servem de base para o registro público.
const clientBaseSchema = z.object({
    name: z
        .string({ error: 'Nome é obrigatório' })
        .trim()
        .min(3, 'Nome deve ter no mínimo 3 caracteres')
        .max(255, 'Nome deve ter no máximo 255 caracteres'),
    email: emailSchema,
    phone: phoneSchema,
})

// Não existe rota POST /clients na API atual: clientes são criados via
// /auth/register. O schema fica pronto para um recurso de clientes futuro.
const createClientSchema = clientBaseSchema

module.exports = { clientBaseSchema, createClientSchema }
