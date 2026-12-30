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

const passwordSchema = z
    .string({ error: 'Senha é obrigatória' })
    .min(6, 'A senha deve ter no mínimo 6 caracteres')
    .max(72, 'A senha deve ter no máximo 72 caracteres')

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

// Cadastro de cliente pelo painel (POST /clients). `role` nunca vem do body.
const createClientSchema = clientBaseSchema.extend({
    password: passwordSchema,
})

module.exports = { clientBaseSchema, createClientSchema, passwordSchema, phoneSchema }
