import { describe, expect, it } from 'vitest'
import {
  formatDateBR,
  getTodaySaoPaulo,
  parseDateOnly,
  TIMEZONE,
  toDateOnlyString,
} from './date'

describe('date utils', () => {
  it('normaliza strings e Dates sem deslocamento indevido de UTC', () => {
    expect(TIMEZONE).toBe('America/Sao_Paulo')
    expect(toDateOnlyString('2026-10-10T15:30:00.000Z')).toBe('2026-10-10')
    expect(toDateOnlyString(new Date(Date.UTC(2026, 9, 10)))).toBe('2026-10-10')
    expect(toDateOnlyString(new Date(2026, 9, 10, 12, 0, 0))).toBe('2026-10-10')
  })

  it('retorna vazio para entradas inválidas', () => {
    expect(toDateOnlyString(null)).toBe('')
    expect(toDateOnlyString('')).toBe('')
    expect(toDateOnlyString(new Date('invalid'))).toBe('')
    expect(toDateOnlyString(12345)).toBe('')
  })

  it('converte data-only em Date local ao meio-dia', () => {
    const date = parseDateOnly('2026-10-10')

    expect(date).toBeInstanceOf(Date)
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(9)
    expect(date.getDate()).toBe(10)
    expect(date.getHours()).toBe(12)
    expect(parseDateOnly('10/10/2026')).toBeNull()
    expect(parseDateOnly(null)).toBeNull()
  })

  it('formata data no padrão brasileiro', () => {
    expect(formatDateBR('2026-10-10')).toBe('10/10/2026')
    expect(formatDateBR('inválida')).toBe('')
  })

  it('calcula o dia atual no fuso de São Paulo', () => {
    expect(getTodaySaoPaulo(new Date('2026-01-01T02:30:00.000Z'))).toBe('2025-12-31')
    expect(getTodaySaoPaulo(new Date('2026-01-01T03:00:00.000Z'))).toBe('2026-01-01')
  })
})
