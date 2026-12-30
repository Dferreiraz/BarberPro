require('dotenv').config()
const pool = require('./database/pool')
const logger = require('./config/logger')
const { getJwtSecret } = require('./config/auth')
const app = require('./app')

const PORT = process.env.PORT || 3333

// Descreve o erro de conexão sem expor credenciais ou connection strings.
const describeDbError = (error) => {
    const parts = [`mensagem: ${error.message || 'erro desconhecido'}`]

    if (error.code) parts.push(`código: ${error.code}`)
    if (error.errno) parts.push(`errno: ${error.errno}`)
    if (error.syscall) parts.push(`syscall: ${error.syscall}`)
    if (error.address) parts.push(`endereço: ${error.address}${error.port ? `:${error.port}` : ''}`)
    if (error.severity) parts.push(`severidade: ${error.severity}`)
    if (error.detail) parts.push(`detalhe: ${error.detail}`)
    if (error.hint) parts.push(`dica do banco: ${error.hint}`)

    // Node pode agrupar várias tentativas de conexão em um AggregateError.
    if (Array.isArray(error.errors) && error.errors.length > 0) {
        const suberros = error.errors
            .map((e) => [e.code, e.message].filter(Boolean).join(' - '))
            .join('; ')
        parts.push(`tentativas: ${suberros}`)
    }

    return parts.join(' | ')
}

const startServer = async () => {
    try {
        getJwtSecret()
    } catch (error) {
        logger.error(`Configuração de autenticação inválida: ${error.message}`)
        process.exit(1)
    }

    const connectionMode = process.env.DATABASE_URL
        ? 'DATABASE_URL'
        : 'DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME'

    try {
        await pool.query('SELECT NOW()')
        logger.info('Banco de dados PostgreSQL conectado com sucesso!')
        logger.info(`Modo de conexão: ${connectionMode}`)
    } catch (error) {
        logger.error(`Falha ao conectar no banco de dados (modo: ${connectionMode}). ${describeDbError(error)}`)
        logger.error('Verifique as variáveis de ambiente do banco e se o servidor PostgreSQL está acessível.')
        process.exit(1)
    }

    app.listen(PORT, () => {
        logger.info(`Servidor rodando na porta ${PORT}`)
        logger.info(`Ambiente: ${process.env.NODE_ENV || 'development'}`)
    })
}

// Captura de erros não tratados (Promises rejeitadas).
// Registra apenas informações seguras: nunca o objeto da promise ou o motivo
// completo, que podem conter dados sensíveis.
process.on('unhandledRejection', (reason) => {
    if (reason instanceof Error) {
        const code = reason.code ? ` (código: ${reason.code})` : ''
        logger.error(`Unhandled Rejection: ${reason.message}${code}`)
    } else {
        logger.error(`Unhandled Rejection: motivo não identificado (tipo: ${typeof reason})`)
    }
})

startServer()
