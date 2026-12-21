const { z } = require('zod')
const { clientBaseSchema } = require('./clientValidator')

const emailSchema = z
    .string({ error: 'E-mail é obrigatório' })
    .trim()
    .pipe(z.email('Formato de e-mail inválido'))

const passwordSchema = z
    .string({ error: 'Senha é obrigatória' })
    .min(6, 'A senha deve ter no mínimo 6 caracteres')
    .max(72, 'A senha deve ter no máximo 72 caracteres')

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
