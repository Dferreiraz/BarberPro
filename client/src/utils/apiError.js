export const COLD_START_MESSAGE = 'Servidor demorou para responder ou está acordando. Tente novamente.'

const RETRYABLE_STATUS = [502, 503, 504]

export const isNetworkOrTimeoutError = (error) => {
    if (!error) return false
    if (error.code === 'ECONNABORTED') return true

    const status = error.response?.status
    if (RETRYABLE_STATUS.includes(status)) return true

    return !error.response && (error.message === 'Network Error' || error.code === 'ERR_NETWORK')
}

export const getApiErrorMessage = (error, fallback = 'Não foi possível concluir a operação.') => {
    if (isNetworkOrTimeoutError(error)) {
        return COLD_START_MESSAGE
    }
    return error?.response?.data?.message || fallback
}
