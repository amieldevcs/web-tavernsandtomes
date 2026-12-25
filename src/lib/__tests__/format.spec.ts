import { describe, expect, it } from 'vitest'
import { formatDate } from '../format'

describe('formatDate', () => {
  it('formats bare dates and full API timestamps alike', () => {
    expect(formatDate('2026-12-30T12:00:00+00:00')).toBe(formatDate('2026-12-30'))
  })
  it('leaves what it cannot read alone', () => {
    expect(formatDate('soon')).toBe('soon')
    expect(formatDate(null)).toBe('')
  })
})
