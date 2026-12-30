const { ZodError } = require('zod')
const logger = require('../config/logger')
const AppError = require('../utils/AppError')

const JWT_ERRORS = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError']

// Mapeia códigos de erro do PostgreSQL sem expor mensagens internas do banco.
const PG_ERROR_MAP = {
    '23505': { statusCode: 409, code: 'CONFLICT', message: 'Registro já existente' },
    '23514': { statusCode: 400, code: 'INVALID_DATA', message: 'Dados inválidos' },
    '23503': { statusCode: 409, code: 'CONFLICT', message: 'Operação conflita com registros relacionados' },
    '22P02': { statusCode: 400, code: 'INVALID_INPUT', message: 'Parâmetro inválido' },
}

const GENERIC_SERVER_MESSAGE = 'Erro interno do servidor. Nossa equipe foi notificada.'

const isHttpStatus = (value) => Number.isInteger(value) && value >= 400 && value <= 599

const errorMiddleware = (err, req, res, next) => {
    const isDev = process.env.NODE_ENV === 'development'

    const isZodError = err instanceof ZodError || err.name === 'ZodError'
    const isJwtError = JWT_ERRORS.includes(err.name)

    let statusCode = 500
    let code = 'INTERNAL_ERROR'
    let message = GENERIC_SERVER_MESSAGE
    let validationErrors

    if (isZodError) {
        statusCode = 400
        code = 'VALIDATION_ERROR'
        message = 'Dados inválidos'
        validationErrors = err.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message
        }))
    } else if (isJwtError) {
        statusCode = 401
        code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
        message = err.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido'
    } else if (err instanceof AppError) {
        statusCode = isHttpStatus(err.statusCode) ? err.statusCode : 500
        code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR')
        message = statusCode >= 500 && !isDev ? GENERIC_SERVER_MESSAGE : err.message
    } else if (err.type === 'entity.parse.failed') {
        statusCode = 400
        code = 'INVALID_JSON'
        message = 'JSON inválido no corpo da requisição'
    } else if (err.type === 'entity.too.large') {
        statusCode = 413
        code = 'PAYLOAD_TOO_LARGE'
        message = 'Payload muito grande'
    } else if (PG_ERROR_MAP[err.code]) {
        const mapped = PG_ERROR_MAP[err.code]
        statusCode = mapped.statusCode
        code = mapped.code
        message = mapped.message
    } else if (isHttpStatus(err.statusCode)) {
        statusCode = err.statusCode
        code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR')
        message = statusCode >= 500 && !isDev ? GENERIC_SERVER_MESSAGE : (err.message || GENERIC_SERVER_MESSAGE)
    }

    const logMessage = isDev
        ? `[${req.method}] ${req.path} | ${message} | Stack: ${err.stack}`
        : `[${req.method}] ${req.path} | IP: ${req.ip} | ${message}`

    // Erros 5xx são críticos (error), 4xx são avisos de uso/regra de negócio (warn)
    if (statusCode >= 500) {
        logger.error(logMessage)
    } else {
        logger.warn(logMessage)
    }

    const response = {
        success: false,
        message,
        code,
    }

    if (validationErrors) {
        response.errors = validationErrors
    }

    res.status(statusCode).json(response)
}

module.exports = errorMiddleware
