const validate = (schema, source = 'body') => (req, res, next) => {
    const result = schema.safeParse(req[source])

    if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
            field: issue.path.join('.') || source,
            message: issue.message,
        }))

        return res.status(400).json({
            success: false,
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos',
            errors,
        })
    }

    // Substitui o valor original pelo dado validado e normalizado (campos não
    // declarados no schema são descartados, ex.: role, totalPrice e client_id).
    req[source] = result.data
    next()
}

module.exports = validate
