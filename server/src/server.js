require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const pool = require('./database/pool')
const logger = require('./config/logger')
const { getJwtSecret } = require('./config/auth')
const swaggerUi = require('swagger-ui-express')
const swaggerSpec = require('./config/swagger')

// Importação das Rotas
const authRoutes = require('./routes/authRoutes')
const userRoutes = require('./routes/userRoutes')
const serviceRoutes = require('./routes/serviceRoutes')
const appointmentRoutes = require('./routes/appointmentRoutes')
const barberRoutes = require('./routes/barberRoutes')
const financialRoutes = require('./routes/financialRoutes')
const clientRoutes = require('./routes/clientRoutes')

// Importação dos Middlewares
const errorMiddleware = require('./middlewares/errorMiddleware')
const AppError = require('./utils/AppError')

const app = express()

// Confia no proxy reverso à frente da API (Render = 1 hop) para que req.ip e o
// rate limit usem o IP real do cliente. Configurável via TRUST_PROXY.
const parseTrustProxy = (value) => {
    if (value === undefined) return 1
    const trimmed = String(value).trim()
    if (trimmed === '') return 1
    if (trimmed === 'true') return true
    if (trimmed === 'false') return false
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    return trimmed
}

app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY))

// Cabeçalhos de segurança HTTP (antes das rotas).
app.use(helmet())

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '')

const allowedOrigins = (process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : ['http://localhost:5173', 'http://localhost:3000']
).map(normalizeOrigin).filter(Boolean)

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true)
        } else {
            logger.warn(`Tentativa de CORS bloqueada para origem: ${origin}`)
            callback(new AppError('Origem não permitida pelo CORS', 403, 'CORS_NOT_ALLOWED'))
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json())
// O Swagger UI usa scripts/estilos inline: relaxa apenas o CSP desta rota.
app.use(
    '/api-docs',
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:']
        }
    }),
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
)

// Registro das Rotas
app.use('/auth', authRoutes)
app.use('/users', userRoutes)
app.use('/services', serviceRoutes)
app.use('/appointments', appointmentRoutes)
app.use('/barbers', barberRoutes)
app.use('/financial', financialRoutes)
app.use('/clients', clientRoutes)

app.get('/', (req, res) => {
    res.json({ message: 'BarberPro API está rodando!' })
})

// Handler 404 global para rotas não encontradas.
app.use((req, res, next) => {
    res.status(404).json({ success: false, code: 'ROUTE_NOT_FOUND', message: 'Rota não encontrada' })
})

app.use(errorMiddleware)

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