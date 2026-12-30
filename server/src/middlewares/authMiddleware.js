const jwt = require('jsonwebtoken')
const { getJwtSecret } = require('../config/auth')

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader) {
    const error = new Error('Token não fornecido')
    error.statusCode = 401
    return next(error)
  }

  const token = authHeader.split(' ')[1]

  if (!token) {
    const error = new Error('Token não fornecido')
    error.statusCode = 401
    return next(error)
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })

    // Interface usada pelo authorizeRole (mantém os campos antigos por compatibilidade).
    req.user = { id: decoded.id, role: decoded.role }
    req.userId = decoded.id
    req.userRole = decoded.role

    next()
  } catch (error) {
    // Preserva JsonWebTokenError/TokenExpiredError para o errorMiddleware mapear 401.
    next(error)
  }
}

module.exports = authMiddleware
