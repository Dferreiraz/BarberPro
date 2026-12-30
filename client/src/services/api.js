import axios from 'axios'
import useAuthStore from '../store/useAuthStore'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333',
})

// Interceptor para adicionar o token automaticamente
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('@BarberPro:token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// Interceptor de resposta: em 401 (sessão expirada/inválida), limpa a sessão e volta ao login.
// A própria tentativa de login é ignorada para preservar a mensagem de credenciais inválidas.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLoginRequest = error.config?.url?.includes('/auth/login')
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
