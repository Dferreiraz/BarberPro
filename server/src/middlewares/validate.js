const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
            field: issue.path.join('.') || 'body',
            message: issue.message,
        }))

        return res.status(400).json({
            message: 'Dados inválidos',
            errors,
        })
    }

    // Substitui o body pelo dado validado e normalizado (campos não declarados
    // no schema são descartados, ex.: role, totalPrice e client_id).
    req.body = result.data
    next()
}

module.exports = validate
