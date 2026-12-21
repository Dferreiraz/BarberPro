const { z } = require('zod')
const { clientBaseSchema, passwordSchema } = require('./clientValidator')

const emailSchema = z
    .string({ error: 'E-mail é obrigatório' })
    .trim()
    .pipe(z.email('Formato de e-mail inválido'))

const loginSchema = z.object({
    email: emailSchema,
    password: z.string({ error: 'Senha é obrigatória' }).min(1, 'Senha é obrigatória'),
})

// O campo `role` não é declarado de propósito: o registro público sempre cria
// usuários como "client" (ver authService.register).
const registerSchema = clientBaseSchema.extend({
    password: passwordSchema,
})

const forgotPasswordSchema = z.object({
    email: emailSchema,
})

const resetPasswordSchema = z.object({
    token: z.string({ error: 'Código é obrigatório' }).trim().min(1, 'Código é obrigatório'),
    newPassword: passwordSchema,
})

module.exports = {
    loginSchema,
    registerSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
}
