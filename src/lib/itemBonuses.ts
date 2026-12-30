import { bonusText } from '@/lib/items'
import type { CharacterItem, CharacterSheet } from '@/types/character'
import type { ItemBonus } from '@/types/inventory'

// What the magic items a character wears do to the numbers on the sheet. The targets are the ones
// of App\Enums\ItemBonusTarget. Pure functions, tested in __tests__/itemBonuses.spec.ts.

// One thing a number is made of. The values of all parts together are the number.
export interface BonusPart { label: string; value: number }

export const total = (parts: BonusPart[]): number => parts.reduce((sum, p) => sum + p.value, 0)

// "Adamantine Plate (18) + Pariah's Shield (2)"
export const formula = (parts: BonusPart[]): string => parts.map((p) => `${p.label} (${p.value})`).join(' + ')

// The conditions a bonus can have (App\Services\Dnd\ItemBonusRules). One we don't know never counts.
function isMet(condition: string, c: CharacterSheet): boolean {
  const wears = (shield: boolean) => c.items.some((i) => i.is_equipped && i.armor && (i.category === 'shield') === shield)
  switch (condition) {
    case 'no_armor': return !wears(false)
    case 'no_shield': return !wears(true)
    case 'good_alignment': return /good/i.test(c.alignment)
    case 'evil_alignment': return /evil/i.test(c.alignment)
    case 'cleric_or_paladin': return c.classes.some((k) => /^(cleric|paladin)$/i.test(k.name))
    default: return false
  }
}

const needsAttunement = (i: CharacterItem) => i.requires_attunement && !i.is_attuned
const counts = (i: CharacterItem, b: ItemBonus, c: CharacterSheet) => !needsAttunement(i) && (b.when ?? []).every((w) => isMet(w, c))

// Every bonus of the equipped items to one of these targets.
function equippedBonuses(c: CharacterSheet, targets: string[]) {
  return c.items.filter((i) => i.is_equipped)
    .flatMap((item) => item.bonuses.filter((bonus) => targets.includes(bonus.target)).map((bonus) => ({ item, bonus })))
}

// Adds the bonuses to one target to the parts of a number. First what replaces the number (Belt of
// Giant Strength: "your Strength is 21"), then what adds to it.
export function withBonuses(c: CharacterSheet, parts: BonusPart[], ...targets: string[]): BonusPart[] {
  const seen = new Set<string>()
  const active = equippedBonuses(c, targets).filter(({ item, bonus }) => {
    // 5e rule: two items with the same name don't add up.
    const key = `${item.name}|${bonus.target}|${bonus.type}`
    if (!counts(item, bonus, c) || seen.has(key)) return false
    return !!seen.add(key)
  })

  let result = parts
  for (const type of ['set', 'at_least'] as const) {
    for (const { item, bonus } of active.filter((a) => a.bonus.type === type)) {
      if (type === 'set' || total(result) < bonus.value) result = [{ label: item.name, value: bonus.value }]
    }
  }
  for (const { item, bonus } of active.filter((a) => a.bonus.type === 'add')) {
    const now = total(result)
    // "To a maximum of 20" stops the bonus there; it never lowers a score that is higher already.
    const added = bonus.max === undefined ? bonus.value : Math.max(0, Math.min(bonus.value, bonus.max - now))
    if (!added) continue
    // Magic armor is one part: "Dwarven Plate (20)", not 18 and 2.
    result = result.some((p) => p.label === item.name)
      ? result.map((p) => (p.label === item.name ? { ...p, value: p.value + added } : p))
      : [...result, { label: item.name, value: added }]
  }
  return result
}

// The same character with the same gear, but without its magic bonuses: to see what those changed.
export const withoutBonuses = (c: CharacterSheet): CharacterSheet => ({ ...c, items: c.items.map((i) => ({ ...i, bonuses: [] })) })

// Bonuses of equipped items that don't count right now, for the tooltips.
export function idleBonuses(c: CharacterSheet, targets: string[]): string[] {
  return equippedBonuses(c, targets).filter(({ item, bonus }) => !counts(item, bonus, c))
    .map(({ item, bonus }) => `${item.name}: ${bonusText(bonus)}${needsAttunement(item) ? ', needs attunement' : ''}`)
}
