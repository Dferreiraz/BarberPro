const MIN_JWT_SECRET_LENGTH = 32

// Lê o segredo do JWT e falha com mensagem clara se estiver ausente ou fraco.
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET

    if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
        throw new Error(
            `JWT_SECRET ausente ou inválido: configure uma chave com pelo menos ${MIN_JWT_SECRET_LENGTH} caracteres.`
        )
    }

    return secret
}

module.exports = { getJwtSecret, MIN_JWT_SECRET_LENGTH }
