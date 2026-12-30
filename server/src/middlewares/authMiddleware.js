const jwt = require('jsonwebtoken')
const { getJwtSecret } = require('../config/auth')
const AppError = require('../utils/AppError')

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader) {
    return next(new AppError('Token não fornecido', 401, 'TOKEN_MISSING'))
  }

  const token = authHeader.split(' ')[1]

  if (!token) {
    return next(new AppError('Token não fornecido', 401, 'TOKEN_MISSING'))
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
