// Factory de autorização por role.
// Deve ser usado SEMPRE depois do authMiddleware, que popula req.user.
const authorizeRole = (...roles) => (req, res, next) => {
    if (!req.user) {
        const error = new Error('Token não fornecido')
        error.statusCode = 401
        return next(error)
    }

    if (!roles.includes(req.user.role)) {
        const error = new Error('Acesso negado')
        error.statusCode = 403
        return next(error)
    }

    next()
}

module.exports = authorizeRole
