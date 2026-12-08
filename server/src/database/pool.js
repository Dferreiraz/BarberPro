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
const databaseUrl = process.env.DATABASE_URL

// Quando a connection string já define SSL (ex.: sslmode=require), deixamos o
// pg interpretá-la para preservar suas opções (CA customizada, sslmode etc.).
const urlDefinesSsl = Boolean(databaseUrl) && /[?&](sslmode|ssl)=/i.test(databaseUrl)

const poolConfig = databaseUrl
    ? {
        ...poolOptions,
        connectionString: databaseUrl,
        // Sem configuração de SSL na URL, exige SSL com validação do
        // certificado, que é o comportamento esperado pelo Neon.
        ...(urlDefinesSsl ? {} : { ssl: { rejectUnauthorized: true } }),
    }
    : {
        ...poolOptions,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        // SSL desativado por padrão no ambiente local. Quando habilitado,
        // o certificado é validado (cadeia do sistema ou NODE_EXTRA_CA_CERTS).
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
    }

const pool = new Pool(poolConfig)

// Teste de conexão simples
pool.on('connect', () => {
    console.log('Conectado ao banco de dados PostgreSQL!')
})

pool.on('error', (err) => {
    // Erros em clientes ociosos são registrados, mas não encerram o processo:
    // o próprio pool descarta o cliente com problema e pode criar outro.
    // Não registrar o objeto de erro, credenciais nem a connection string.
    console.error(
        'Erro inesperado no pool do PostgreSQL:',
        err.message || 'erro desconhecido',
        err.code ? `(código: ${err.code})` : ''
    )
})

module.exports = pool
