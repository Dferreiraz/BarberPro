const { ZodError } = require('zod')
const logger = require('../config/logger')

const JWT_ERRORS = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError']

const errorMiddleware = (err, req, res, next) => {
    // 1. Listas de erros conhecidos para fallback de status code
    const businessErrors = [
        'E-mail ou senha inválidos',
        'Este Email já está cadastrado',
        'Este horário já está reservado',
        'Status inválido',
        'Agendamento não encontrado',
        'Perfil de barbeiro não encontrado',
        'Serviço não encontrado'
    ]

    const authErrors = [
        'Token não fornecido',
        'Token inválido ou expirado',
        'Acesso negado'
    ]

    // 2. Determinar o Status Code e a mensagem
    const isZodError = err instanceof ZodError || err.name === 'ZodError'
    const isJwtError = JWT_ERRORS.includes(err.name)

    let statusCode = 500
    let message = err.message || 'Algo deu errado na requisição.'
    let validationErrors

    if (isZodError) {
        statusCode = 400
        message = 'Dados inválidos'
        validationErrors = err.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message
        }))
    } else if (isJwtError) {
        statusCode = 401
        message = err.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido'
    } else if (err.statusCode) {
        statusCode = err.statusCode
    } else if (authErrors.some((errorMsg) => message.includes(errorMsg))) {
        statusCode = 401
    } else if (businessErrors.some((errorMsg) => message.includes(errorMsg))) {
        statusCode = 400
    } else if (err.name === 'ValidationError' || err.code === '23505') {
        // 23505: unique constraint do PostgreSQL
        statusCode = 400
    }

    // 3. Log Estruturado com Winston
    const isDev = process.env.NODE_ENV === 'development'

    const logMessage = isDev
        ? `[${req.method}] ${req.path} | ${message} | Stack: ${err.stack}`
        : `[${req.method}] ${req.path} | IP: ${req.ip} | ${message}`

    // Erros 5xx são críticos (error), 4xx são avisos de uso/regra de negócio (warn)
    if (statusCode >= 500) {
        logger.error(logMessage)
    } else {
        logger.warn(logMessage)
    }

    // 4. Resposta ao Cliente (mantém o contrato { message, error })
    const response = {
        // Em produção, erros 500 nunca revelam a mensagem real do banco/sistema
        message: (statusCode === 500 && !isDev)
            ? 'Erro interno do servidor. Nossa equipe foi notificada.'
            : message,
        error: isDev ? message : undefined
    }

    if (validationErrors) {
        response.errors = validationErrors
    }

    res.status(statusCode).json(response)
}

module.exports = errorMiddleware
