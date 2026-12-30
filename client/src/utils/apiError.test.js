import { describe, expect, it } from 'vitest'
import {
  COLD_START_MESSAGE,
  getApiErrorMessage,
  isNetworkOrTimeoutError,
} from './apiError'

describe('apiError utils', () => {
  it('classifica timeout, erro de rede e 502/503/504 como recuperáveis', () => {
    expect(isNetworkOrTimeoutError({ code: 'ECONNABORTED' })).toBe(true)
    expect(isNetworkOrTimeoutError({ code: 'ERR_NETWORK', message: 'Network Error' })).toBe(true)
    expect(isNetworkOrTimeoutError({ message: 'Network Error' })).toBe(true)
    expect(isNetworkOrTimeoutError({ response: { status: 502 } })).toBe(true)
    expect(isNetworkOrTimeoutError({ response: { status: 503 } })).toBe(true)
    expect(isNetworkOrTimeoutError({ response: { status: 504 } })).toBe(true)
  })

  it('não classifica erros de negócio/autenticação como cold start', () => {
    expect(isNetworkOrTimeoutError(null)).toBe(false)
    expect(isNetworkOrTimeoutError({ response: { status: 400 } })).toBe(false)
    expect(isNetworkOrTimeoutError({ response: { status: 401 } })).toBe(false)
    expect(isNetworkOrTimeoutError({ response: { status: 500 } })).toBe(false)
  })

  it('retorna mensagem de cold start para rede/timeout e mensagem do servidor caso contrário', () => {
    expect(getApiErrorMessage({ code: 'ECONNABORTED' })).toBe(COLD_START_MESSAGE)
    expect(getApiErrorMessage({ response: { status: 503 } })).toBe(COLD_START_MESSAGE)
    expect(
      getApiErrorMessage({
        response: { status: 401, data: { message: 'E-mail ou senha inválidos' } },
      })
    ).toBe('E-mail ou senha inválidos')
    expect(
      getApiErrorMessage({ response: { status: 400, data: {} } }, 'Mensagem padrão')
    ).toBe('Mensagem padrão')
    expect(getApiErrorMessage({}))
      .toBe('Não foi possível concluir a operação.')
  })
})
