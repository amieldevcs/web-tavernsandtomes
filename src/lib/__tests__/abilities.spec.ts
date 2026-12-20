import { describe, expect, it } from 'vitest'
import { abilityModifier, checkBonus, formatModifier, proficiencyBonusForLevel, SKILLS } from '@/lib/abilities'

describe('abilityModifier', () => {
  it('follows floor((score - 10) / 2)', () => {
    expect([1, 8, 9, 10, 11, 15, 20, 30].map(abilityModifier)).toEqual([-5, -1, -1, 0, 0, 2, 5, 10])
  })
})

describe('formatModifier', () => {
  it('always shows a sign', () => {
    expect([formatModifier(2), formatModifier(0), formatModifier(-1)]).toEqual(['+2', '+0', '-1'])
  })
})

describe('checkBonus', () => {
  it('adds the proficiency bonus once when proficient, twice with expertise', () => {
    expect(checkBonus(14, 'none', 2)).toBe(2)
    expect(checkBonus(14, 'proficient', 2)).toBe(4)
    expect(checkBonus(14, 'expert', 2)).toBe(6)
    expect(checkBonus(8, 'proficient', 3)).toBe(2)
  })
})

describe('SKILLS', () => {
  it('lists the 18 skills once each', () => {
    expect(new Set(SKILLS.map((s) => s.key)).size).toBe(18)
  })
})

describe('proficiencyBonusForLevel', () => {
  it('follows the 5e table', () => {
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonusForLevel)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6])
  })
  it('clamps levels outside 1-20', () => {
    expect(proficiencyBonusForLevel(0)).toBe(2)
    expect(proficiencyBonusForLevel(25)).toBe(6)
  })
})
