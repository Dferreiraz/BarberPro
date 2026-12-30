import axios from 'axios'
import useAuthStore from '../store/useAuthStore'
import { isNetworkOrTimeoutError } from '../utils/apiError'

const MAX_RETRIES = 2
const RETRY_BASE_DELAY_MS = 1000

const wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay))

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333',
    timeout: 20000,
})

// Interceptor para adicionar o token automaticamente
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('@BarberPro:token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// Interceptor de resposta: retry em GETs idempotentes durante cold start/instabilidade
// de rede e logout automático em 401 (exceto na própria tentativa de login).
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config
        const isGetRequest = config?.method?.toLowerCase() === 'get'
        const retryCount = config?.__retryCount || 0

        if (isGetRequest && retryCount < MAX_RETRIES && isNetworkOrTimeoutError(error)) {
            config.__retryCount = retryCount + 1
            await wait(RETRY_BASE_DELAY_MS * (2 ** retryCount))
            return api(config)
        }

        const isLoginRequest = config?.url?.includes('/auth/login')
        if (error.response?.status === 401 && !isLoginRequest) {
            useAuthStore.getState().logout()
            if (window.location.pathname !== '/login') {
                window.location.assign('/login')
            }
        }
        return Promise.reject(error)
    }
)

export default api
