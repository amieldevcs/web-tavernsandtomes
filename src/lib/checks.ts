import { ABILITIES, SKILLS } from '@/lib/abilities'
import { abilityCheckParts, initiativeParts, modifierOf, proficiencyParts, saveParts, skillParts } from '@/lib/characterSheet'
import { total } from '@/lib/itemBonuses'
import { rollError, toInt, type RollFields } from '@/lib/rolls'
import { damageParts, highestSlot, statusOf } from '@/lib/spells'
import type { CharacterSheet } from '@/types/character'
import type { SessionEvent } from '@/types/session'
import type { ClassCasting, Spell, Spellcasting } from '@/types/spells'

// What the quick logs can fill in by themselves from a character sheet. Always a suggestion: the
// table may know something the sheet doesn't (Guidance, a feat, a house rule).

// The modifier for a "Purpose / Skill" of the quick log: "Stealth", "Dexterity save"...
export function purposeModifier(c: CharacterSheet, purpose: string): number | null {
  const skill = SKILLS.find((s) => s.label === purpose)
  if (skill) return total(skillParts(c, skill.key))
  if (purpose === 'Initiative') return total(initiativeParts(c))
  const ability = ABILITIES.find((a) => purpose === `${a.label} check` || purpose === `${a.label} save`)
  if (ability) return total(purpose.endsWith('save') ? saveParts(c, ability.key) : abilityCheckParts(c, ability.key))
  return null // a death save adds nothing
}

export interface WeaponAttack { name: string; attack: number | null; dice: string; modifier: number | null; type: string }

// The attacks a character can make with the weapons it owns, equipped ones first (PHB, "Making an
// Attack"): d20 + ability modifier + proficiency, damage dice + the same ability modifier.
// Strength for melee, Dexterity for ranged, the better one for a finesse weapon.
export function weaponAttacks(c: CharacterSheet): WeaponAttack[] {
  const [str, dex, proficiency] = [modifierOf(c, 'str'), modifierOf(c, 'dex'), total(proficiencyParts(c))]
  const seen = new Set<string>()
  const weapons = c.items.filter((i) => i.weapon?.damage_dice)
    .sort((a, b) => Number(b.is_equipped) - Number(a.is_equipped) || a.name.localeCompare(b.name))
    .filter((i) => !seen.has(i.name) && !!seen.add(i.name))
    .map((i) => {
      const finesse = i.weapon!.properties.some((p) => p.toLowerCase() === 'finesse')
      const ability = finesse ? Math.max(str, dex) : i.weapon!.range_type === 'ranged' ? dex : str
      return {
        name: i.name, attack: ability + (i.is_proficient ? proficiency : 0) + i.bonus,
        dice: i.weapon!.damage_dice!, modifier: ability + i.bonus, type: i.weapon!.damage_type?.toLowerCase() ?? '',
      }
    })
  // Everybody can punch: 1 + Strength, always proficient.
  return [...weapons, { name: 'Unarmed Strike', attack: str + proficiency, dice: '1', modifier: str, type: 'bludgeoning' }]
}

// A monster has no sheet, but it usually attacks the same way again: what it used earlier in this
// log, "Goblin 2" the same as "Goblin 1". Newest first; not from a critical hit, its dice are doubled.
export function loggedAttacks(events: SessionEvent[], attacker: string): WeaponAttack[] {
  const kind = (name: string | null) => (name ?? '').replace(/\s*\d+$/, '').toLowerCase()
  const found = new Map<string, WeaponAttack>()
  for (const { log_action, log_characters, details: d } of [...events].reverse()) {
    if (log_action !== 'attack' || !d?.weapon || d.critical || kind(log_characters) !== kind(attacker) || found.has(d.weapon)) continue
    found.set(d.weapon, {
      name: d.weapon, attack: d.roll?.modifier ?? null, dice: d.damage_roll?.dice ?? '',
      modifier: d.damage_roll?.modifier ?? null, type: d.damage_roll?.type ?? '',
    })
  }
  return [...found.values()]
}

// ---- Spells -----------------------------------------------------------------------------------

export interface CastableSpell { spell: Spell; casting: ClassCasting; ready: boolean }

// The spells of a character: what can be cast now first, then the rest of the class list. A wizard
// casts rituals straight from the spellbook, so those count as ready.
export function castableSpells(data: Spellcasting, spells: Map<number, Spell>): CastableSpell[] {
  const found = new Map<number, CastableSpell>()
  for (const casting of data.classes) {
    const ids = [...casting.gained.map((g) => g.spell_id), ...casting.picks.map((p) => p.spell_id), ...casting.options]
    for (const id of ids) {
      const spell = spells.get(id)
      if (!spell || found.get(id)?.ready) continue
      const status = statusOf(casting, spell)
      const ready = status === 'book' ? spell.ritual : status !== null
      if (!found.has(id) || ready) found.set(id, { spell, casting, ready })
    }
  }
  return [...found.values()].sort((a, b) =>
    Number(b.ready) - Number(a.ready) || a.spell.level - b.spell.level || a.spell.name.localeCompare(b.spell.name))
}

export type SpellEffect = 'damage' | 'healing' | 'buff' | 'other'
// The compendium also writes dice for things that are no damage: "temp hp" (False Life), "extra max
// hp" (Aid), "hit points affected" (Sleep).
const isHp = (type: string) => /\bhp$|hit points/.test(type)
// A buff = no damage, nothing the target resists, and it lasts: Bless, Haste, Shield of Faith.
export function spellEffect(s: Pick<Spell, 'damage' | 'save_ability' | 'attack_type' | 'duration'>): SpellEffect {
  if (s.damage.some((d) => d.type === 'healing')) return 'healing'
  if (s.damage.some((d) => d.type.endsWith('hp'))) return 'buff'
  if (s.damage.some((d) => isHp(d.type))) return 'other'
  if (s.damage.length) return 'damage'
  return !s.save_ability && !s.attack_type && durationRounds(s) !== null ? 'buff' : 'other'
}

// A round is 6 seconds, so a minute is 10 rounds. null = instantaneous, or until dispelled.
export function durationRounds(s: Pick<Spell, 'duration'>): number | null {
  const match = /(\d+)\s*(round|minute|hour|day)/i.exec(s.duration)
  if (!match) return null
  return Number(match[1]) * { round: 1, minute: 10, hour: 600, day: 14_400 }[match[2]!.toLowerCase() as 'round' | 'minute' | 'hour' | 'day']
}

// The dice of a spell cast with a slot. Several kinds of damage (Flame Strike) are added up in one
// box, so their dice are joined and the types too. Dice that only count sometimes (Toll the Dead:
// "necrotic if already hurt") stay out; the table knows when they do.
export function spellDice(spell: Spell, data: Spellcasting, casting: ClassCasting, slot: number): { dice: string; type: string } {
  const all = damageParts(spell, { characterLevel: data.character_level, modifier: casting.ability_modifier, maxSlot: highestSlot(data) }, slot)
  const always = all.filter((p) => !isHp(p.type) && !/ (if|to) /.test(p.type))
  const parts = always.length ? always : all
  return { dice: parts.map((p) => p.dice).join(' + '), type: parts.map((p) => p.type).join(' and ') }
}

// ---- Did it work? ----------------------------------------------------------------------------

// Against a DC the total has to reach it. A natural 20 is nothing special on a check or a saving
// throw (PHB: only on attack rolls), so it isn't treated as one here.
export function outcomeAgainst(roll: RollFields, dc: string): 'pass' | 'fail' | '' {
  const [sum, target] = [toInt(roll.total), toInt(dc)]
  return sum === null || target === null || rollError(roll, 20) ? '' : sum >= target ? 'pass' : 'fail'
}

// A natural 20 always hits and is critical, a natural 1 always misses. Anything else depends on
// the target's Armor Class, which only the DM knows.
export function attackOutcome(roll: RollFields): 'crit' | 'fail' | '' {
  const result = toInt(roll.result)
  return result === 20 ? 'crit' : result === 1 ? 'fail' : ''
}

// Damage while concentrating: a Constitution save against 10 or half the damage, whichever is higher.
export const concentrationDc = (damage: number) => Math.max(10, Math.floor(damage / 2))
