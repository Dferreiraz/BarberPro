const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const logger = require('./config/logger')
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

module.exports = app
