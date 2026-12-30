// Decodifica o payload de um JWT sem validar assinatura (validação é feita no servidor).
// Retorna null para qualquer token malformado, sem lançar erro.
export function getTokenPayload(token) {
  if (typeof token !== 'string' || !token) return null

  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const payload = JSON.parse(atob(padded))
    return payload && typeof payload === 'object' ? payload : null
  } catch {
    return null
  }
}

export function isTokenExpired(token) {
  const payload = getTokenPayload(token)
  if (!payload || typeof payload.exp !== 'number') return true
  return payload.exp * 1000 <= Date.now()
}
