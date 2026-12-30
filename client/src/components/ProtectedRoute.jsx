import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import useAuthStore from '../store/useAuthStore'
import { isTokenExpired } from '../utils/jwt'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, token, logout } = useAuthStore()
  const hasValidToken = Boolean(token) && !isTokenExpired(token)

  useEffect(() => {
    if (!hasValidToken && token) {
      logout()
    }
  }, [hasValidToken, token, logout])

  // 1. Verifica se está logado e com token dentro da validade
  if (!hasValidToken) {
    return <Navigate to="/login" replace />
  }

  // 2. Verifica se a role do usuário está na lista de permitidos (Autorização)
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace /> // Redireciona para o dashboard se não tiver permissão
  }

  return children
}
