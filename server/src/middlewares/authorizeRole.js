const AppError = require('../utils/AppError')

// Factory de autorização por role.
// Deve ser usado SEMPRE depois do authMiddleware, que popula req.user.
const authorizeRole = (...roles) => (req, res, next) => {
    if (!req.user) {
        return next(new AppError('Token não fornecido', 401, 'TOKEN_MISSING'))
    }

    if (!roles.includes(req.user.role)) {
        return next(new AppError('Acesso negado', 403, 'FORBIDDEN'))
    }

    next()
}

module.exports = authorizeRole
