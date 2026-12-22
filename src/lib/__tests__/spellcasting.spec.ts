import { describe, expect, it } from 'vitest'
import { spellcastingOf } from '@/lib/spellcasting'
import type { RuleClass, RuleSubclass } from '@/types/rules'

const scores = { str: 10, dex: 10, con: 10, int: 16, wis: 8, cha: 20 }
const cls = (slug: string, caster_type: string, spellcasting_ability: string | null, spell_preparation: string | null) =>
  ({ slug, caster_type, spellcasting_ability, spell_preparation }) as RuleClass

const paladin = cls('paladin', 'half', 'cha', 'prepared')
const wizard = cls('wizard', 'full', 'int', 'prepared')
const fighter = cls('fighter', 'none', null, null)
const count = (rule: RuleClass, level: number, ruleset: '2014' | '2024' = '2014') =>
  spellcastingOf(rule, null, level, scores, ruleset)?.count

describe('spellcastingOf', () => {
  it('adds the ability modifier to the level for 2014 prepared casters', () => {
    expect(count(wizard, 1)).toBe(4) // INT 3 + 1
    expect(count(paladin, 5)).toBe(7) // CHA 5 + half of 5, rounded down
    expect(count(cls('cleric', 'full', 'wis', 'prepared'), 1)).toBe(1) // WIS -1 + 1 = 0, but at least 1
    expect(count(cls('artificer', 'artificer', 'int', 'prepared'), 1)).toBe(3) // casts from level 1
  })

  it('starts 2014 half casters at level 2', () => {
    expect(spellcastingOf(paladin, null, 1, scores, '2014')).toMatchObject({ count: 0, startsAt: 2 })
    expect(count(paladin, 1, '2024')).toBe(2)
  })

  it('reads fixed numbers from the class tables', () => {
    const bard = cls('bard', 'full', 'cha', 'known')
    expect([1, 10, 20].map((l) => count(bard, l))).toEqual([4, 14, 22])
    expect([1, 5, 20].map((l) => count(wizard, l, '2024'))).toEqual([4, 9, 25])
  })

  it('has twenty levels in every table', () => {
    const at20 = (slug: string, ruleset: '2014' | '2024') => count(cls(slug, 'full', 'cha', 'known'), 20, ruleset)
    expect(['bard', 'ranger', 'sorcerer', 'warlock'].map((s) => at20(s, '2014'))).toEqual([22, 11, 15, 15])
    expect(['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'].map((s) => at20(s, '2024')))
      .toEqual([22, 22, 22, 15, 15, 22, 15, 25])
  })

  it('takes spellcasting from the subclass when the class has none', () => {
    const knight = { caster_type: 'third', spellcasting_ability: 'int', spell_preparation: 'known' } as RuleSubclass
    expect(spellcastingOf(fighter, null, 5, scores, '2014')).toBeNull()
    expect(spellcastingOf(fighter, knight, 3, scores, '2014')).toMatchObject({ ability: 'int', kind: 'known', count: 3 })
    expect(spellcastingOf(fighter, knight, 2, scores, '2014')?.count).toBe(0)
  })

  it('does not guess for a class it does not know', () => {
    expect(count(cls('blood-hunter', 'full', 'int', 'known'), 3)).toBeNull()
  })
})
