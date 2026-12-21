const jwt = require('jsonwebtoken')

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
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    req.userId = decoded.id
    req.userRole = decoded.role

    next()
  } catch (error) {
    // Preserva JsonWebTokenError/TokenExpiredError para o errorMiddleware mapear 401.
    next(error)
  }
}

module.exports = authMiddleware
