import { create } from 'zustand'
import { isTokenExpired } from '../utils/jwt'

const TOKEN_KEY = '@BarberPro:token'
const USER_KEY = '@BarberPro:user'

const readStoredUser = () => {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    localStorage.removeItem(USER_KEY)
    return null
  }
}

const loadInitialAuth = () => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    return { user: null, token: null }
  }

  const user = readStoredUser()
  if (!user) {
    localStorage.removeItem(TOKEN_KEY)
    return { user: null, token: null }
  }

  return { user, token }
}

const initialAuth = loadInitialAuth()

const useAuthStore = create((set) => ({
  ...initialAuth,

  setAuth: (user, token) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    localStorage.setItem(TOKEN_KEY, token)
    set({ user, token })
  },

  logout: () => {
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_KEY)
    set({ user: null, token: null })
  }
}))

export default useAuthStore
