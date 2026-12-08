const { Pool } = require('pg')
require('dotenv').config()

// Configurações comuns do pool
const poolOptions = {
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
}

// Em produção (ex.: Neon) utiliza a connection string.
// Em desenvolvimento local mantém a conexão por variáveis individuais.
const poolConfig = process.env.DATABASE_URL
    ? {
        ...poolOptions,
        connectionString: process.env.DATABASE_URL,
        // O Neon exige SSL. rejectUnauthorized: false evita falha de
        // verificação do certificado em ambientes sem o CA configurado.
        ssl: { rejectUnauthorized: false },
    }
    : {
        ...poolOptions,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        // SSL desativado por padrão no ambiente local.
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }

const pool = new Pool(poolConfig)

// Teste de conexão simples
pool.on('connect', () => {
    console.log('Conectado ao banco de dados PostgreSQL!')
})

pool.on('error', (err) => {
    // Não registrar credenciais nem a connection string.
    console.error(
        'Erro inesperado no pool do PostgreSQL:',
        err.message,
        err.code ? `(código: ${err.code})` : ''
    )
    process.exit(-1)
})

module.exports = pool
