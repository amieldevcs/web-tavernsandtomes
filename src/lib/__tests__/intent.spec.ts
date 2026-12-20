import { describe, expect, it } from 'vitest'
import { resolveArcaneColor } from '@/lib/intent'

describe('resolveArcaneColor', () => {
  it('uses the main tone of the intent by default', () => {
    expect(resolveArcaneColor('success')).toBe('shine')
    expect(resolveArcaneColor('secondary')).toBe('green')
    expect(resolveArcaneColor('warning')).toBe('orange')
    expect(resolveArcaneColor('danger')).toBe('red')
  })

  it('accepts a tone that belongs to the intent', () => {
    expect(resolveArcaneColor('success', 'blue')).toBe('blue')
    expect(resolveArcaneColor('danger', 'lime')).toBe('lime')
  })

  it('ignores a tone from another intent', () => {
    expect(resolveArcaneColor('success', 'red')).toBe('shine')
  })

  it('lets an explicit arcane colour win (category colours)', () => {
    expect(resolveArcaneColor('success', 'blue', 'purple')).toBe('purple')
    expect(resolveArcaneColor('success', null, 'not-a-colour')).toBe('shine')
  })
})
