import { ABILITIES, abilityModifier } from '@/lib/abilities'
import type { AbilityKey } from '@/types/character'
import type { RuleClass, RuleSubclass, Ruleset } from '@/types/rules'

// How many spells a class knows or prepares at each level (index 0 = level 1), from the class
// tables in the rulebooks. The rules database doesn't have them. Cantrips aren't included.
const BARD_2024 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]
const HALF_2024 = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15]
const WARLOCK = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]
// Eldritch Knight and Arcane Trickster, both rulesets.
const THIRD = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13]

const TABLES: Record<Ruleset, Record<string, number[]>> = {
  '2014': {
    bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    warlock: WARLOCK,
  },
  '2024': {
    bard: BARD_2024,
    cleric: BARD_2024,
    druid: BARD_2024,
    paladin: HALF_2024,
    ranger: HALF_2024,
    sorcerer: [2, 4, ...BARD_2024.slice(2)],
    warlock: WARLOCK,
    wizard: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
  },
}

export interface Spellcasting {
  ability: AbilityKey
  abilityLabel: string
  kind: 'known' | 'prepared'
  // null = this class isn't in the tables (a homebrew class).
  count: number | null
  // The class level spellcasting starts at. Below it, count is 0.
  startsAt: number
}

// A class's spellcasting at a level, or null when it doesn't cast. Each class counts on its own,
// as the multiclassing rules say: a Paladin 3 / Wizard 2 prepares like a level 3 Paladin and
// like a level 2 Wizard.
export function spellcastingOf(
  rule: RuleClass,
  subclass: RuleSubclass | null,
  level: number,
  scores: Record<AbilityKey, number>,
  ruleset: Ruleset,
): Spellcasting | null {
  // A Fighter or Rogue only casts through its subclass (Eldritch Knight, Arcane Trickster).
  const caster = rule.caster_type !== 'none' ? rule : subclass
  const ability = ABILITIES.find((a) => a.key === caster?.spellcasting_ability)
  if (!caster?.caster_type || caster.caster_type === 'none' || !ability) return null

  const type = caster.caster_type
  const kind = caster.spell_preparation ?? 'prepared'
  const startsAt = type === 'third' ? 3 : type === 'half' && ruleset === '2014' ? 2 : 1

  let count: number | null
  const table = type === 'third' ? THIRD : TABLES[ruleset][rule.slug]
  if (level < startsAt) count = 0
  else if (table) count = table[Math.min(level, 20) - 1] ?? null
  // 2014 prepared casters: ability modifier + level (half the level for half casters), at least 1.
  else if (ruleset === '2014' && kind === 'prepared') {
    const levels = type === 'full' ? level : Math.floor(level / 2)
    count = Math.max(1, abilityModifier(scores[ability.key]) + levels)
  } else count = null

  return { ability: ability.key, abilityLabel: ability.label, kind, count, startsAt }
}
