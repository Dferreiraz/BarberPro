import { describe, expect, it } from 'vitest'
import { getTokenPayload, isTokenExpired } from './jwt'

const toBase64Url = (value) =>
  btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const makeToken = (payload) =>
  `${toBase64Url({ alg: 'HS256', typ: 'JWT' })}.${toBase64Url(payload)}.assinatura`

describe('jwt utils', () => {
  it('decodifica o payload de um token com três partes', () => {
    const token = makeToken({ id: 7, role: 'barber', exp: 4102444800 })

    expect(getTokenPayload(token)).toEqual({ id: 7, role: 'barber', exp: 4102444800 })
  })

  it('retorna null para tokens malformados ou ausentes', () => {
    expect(getTokenPayload(null)).toBeNull()
    expect(getTokenPayload('')).toBeNull()
    expect(getTokenPayload('apenas-duas-partes.token')).toBeNull()
    expect(getTokenPayload('a.!!!.c')).toBeNull()
  })

  it('identifica token expirado, válido e sem exp', () => {
    const nowSeconds = Math.floor(Date.now() / 1000)

    expect(isTokenExpired(makeToken({ id: 1, exp: nowSeconds - 60 }))).toBe(true)
    expect(isTokenExpired(makeToken({ id: 1, exp: nowSeconds + 3600 }))).toBe(false)
    expect(isTokenExpired(makeToken({ id: 1 }))).toBe(true)
    expect(isTokenExpired('invalido')).toBe(true)
  })
})
