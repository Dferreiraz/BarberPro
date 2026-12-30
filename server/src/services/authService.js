const crypto = require('node:crypto')
const userRepository = require('../repositories/userRepository')
const pool = require('../database/pool')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const logger = require('../config/logger')
const { getJwtSecret } = require('../config/auth')
const AppError = require('../utils/AppError')

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000
const GENERIC_RESET_MESSAGE = 'Se este e-mail estiver cadastrado, você receberá as instruções para redefinir a senha.'
const INVALID_RESET_TOKEN_MESSAGE = 'Código de recuperação inválido ou expirado. Solicite um novo.'

const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex')

const buildInvalidResetTokenError = () =>
    new AppError(INVALID_RESET_TOKEN_MESSAGE, 400, 'INVALID_RESET_TOKEN')

const authService = {
    register: async (userData) => {
        const client = await pool.connect()
        try {
            await client.query('BEGIN')
            
            const existingUser = await userRepository.findByEmail(userData.email, client)
            if (existingUser) {
                throw new AppError('Este Email já está cadastrado', 409, 'EMAIL_ALREADY_EXISTS')
            }

            const saltRounds = 10
            const passwordHash = await bcrypt.hash(userData.password, saltRounds)

            const dataToSave = {
                name: userData.name,
                email: userData.email,
                passwordHash,
                // Registro público nunca aceita role do cliente: sempre "client".
                role: 'client',
                phone: userData.phone || null
            }

            const newUser = await userRepository.create(dataToSave, client)

            await client.query('COMMIT')
            const { password_hash, ...userWithoutPassword } = newUser
            
            const token = jwt.sign(
                { id: userWithoutPassword.id, role: userWithoutPassword.role },
                getJwtSecret(),
                { expiresIn: '7d', algorithm: 'HS256' }
            )

            return { token, user: userWithoutPassword }

        } catch (error) {
            await client.query('ROLLBACK')
            if (error.code === '23505') {
                logger.warn(`Conflito de e-mail no registro: ${error.code}`)
                throw new AppError('Este Email já está cadastrado', 409, 'EMAIL_ALREADY_EXISTS')
            }
            logger.error(`Erro no registro: ${error.message}`)
            throw error
        } finally {
            client.release()
        }
    },

    login: async (userData) => {
        const user = await userRepository.findByEmail(userData.email)
        const isPasswordValid = user && await bcrypt.compare(userData.password, user.password_hash)
        
        if (!user || !isPasswordValid) {
            throw new AppError('E-mail ou senha inválidos', 401, 'INVALID_CREDENTIALS')
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            getJwtSecret(),
            { expiresIn: '7d', algorithm: 'HS256' }
        )

        const { password_hash, ...userWithoutPassword } = user
        return { token, user: userWithoutPassword }
    },

    requestPasswordReset: async (email) => {
        const user = await userRepository.findByEmail(email)

        // Resposta sempre genérica para não revelar se o e-mail está cadastrado.
        if (!user) {
            return { message: GENERIC_RESET_MESSAGE }
        }

        const resetToken = crypto.randomBytes(32).toString('hex')
        const resetTokenHash = hashResetToken(resetToken)
        const expires = new Date(Date.now() + RESET_TOKEN_TTL_MS)

        await userRepository.updateResetToken(user.id, resetTokenHash, expires)

        // O token bruto não deve trafegar na resposta HTTP; o envio ao usuário
        // (e-mail/WhatsApp) deve ser feito por um canal fora desta resposta.
        return { message: GENERIC_RESET_MESSAGE }
    },

    resetPassword: async (token, newPassword) => {
        const resetTokenHash = hashResetToken(token)
        const user = await userRepository.findByResetToken(resetTokenHash)

        if (!user || !user.reset_token_expires) {
            throw buildInvalidResetTokenError()
        }

        if (new Date() > new Date(user.reset_token_expires)) {
            throw buildInvalidResetTokenError()
        }

        const saltRounds = 10
        const passwordHash = await bcrypt.hash(newPassword, saltRounds)

        // Consumo atômico: só atualiza se o hash ainda for o mesmo e não expirou,
        // garantindo uso único mesmo em requisições concorrentes.
        const updated = await userRepository.updatePassword(user.id, passwordHash, resetTokenHash)
        if (!updated) {
            throw buildInvalidResetTokenError()
        }

        return { message: 'Senha alterada com sucesso!' }
    },

    getAllUsers: async () => {
        const users = await userRepository.findAll()
        return users.map(({ password_hash, ...userWithoutPassword }) => userWithoutPassword)
    }
}

module.exports = authService
