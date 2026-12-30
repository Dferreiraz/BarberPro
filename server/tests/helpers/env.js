const fs = require('node:fs')
const path = require('node:path')

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters-123456'
process.env.CORS_ORIGIN = 'http://allowed.example'

// O logger grava em server/logs; garante o diretório em checkouts limpos de CI.
fs.mkdirSync(path.join(__dirname, '..', '..', 'logs'), { recursive: true })
