import { PROFICIENCY_MULTIPLIER, SKILLS, abilityModifier, type ProficiencyLevel } from '@/lib/abilities'
import { total, withBonuses, type BonusPart } from '@/lib/itemBonuses'
import type { AbilityKey, CharacterSheet, RaceTrait, SkillKey, ToolGrant } from '@/types/character'

// Numbers and texts the character sheet works out from the character. Pure functions, so the
// 5e rules in here are easy to test (see __tests__/characterSheet.spec.ts).

// The sections of the sheet, in the order of the buttons. `route` is a route name.
export const SHEET_SECTIONS = [
  { route: 'characters', label: 'Character', icon: 'player' },
  { route: 'character-abilities', label: 'Abilities & Skills', icon: 'muscle-up' },
  { route: 'character-equipment', label: 'Equipment & Inventory', icon: 'shield' },
  { route: 'character-features', label: 'Traits & Features', icon: 'dragon' },
  { route: 'character-tools', label: 'Proficiencies', icon: 'anvil' },
  { route: 'character-diary', label: 'Diary', icon: 'quill-ink' },
] as const

// The same sheet opened from the party list (/party/:characterId). No Diary: that is private to
// the character's player, and the API refuses it to everyone else.
export const PARTY_SHEET_SECTIONS = SHEET_SECTIONS
  .filter((s) => s.route !== 'character-diary')
  .map((s) => ({ ...s, route: `party-${s.route}` }))

// A saving throw is proficient or not: 5e has no expertise in saves. saving_throw_expertise
// (still in the API) is ignored, so a save stored as expert counts as proficient.
export function saveLevel(c: CharacterSheet, key: AbilityKey): ProficiencyLevel {
  return c.saving_throw_proficiencies.includes(key) ? 'proficient' : 'none'
}

// The API stores plain lists; expert = in the expertise list, proficient = only in the other.
export function skillLevel(c: CharacterSheet, key: SkillKey): ProficiencyLevel {
  if (c.skill_expertise.includes(key)) return 'expert'
  return c.skill_proficiencies.includes(key) ? 'proficient' : 'none'
}

// "Paladin / Wizard", or with levels "Paladin 3 / Wizard 2". A single class needs no level: the
// sheet shows the character's own next to it.
export function classNames(c: CharacterSheet, levels = false): string {
  return c.classes.map((k) => (levels && c.classes.length > 1 ? `${k.name} ${k.level}` : k.name)).join(' / ')
}

// All hit dice, e.g. "3d10 + 2d6". Classes with the same die share a pool: "5d10".
export function hitDice(c: CharacterSheet): string {
  const pools = new Map<number, number>()
  for (const k of c.classes) pools.set(k.hit_die, (pools.get(k.hit_die) ?? 0) + k.level)
  return [...pools].map(([die, count]) => `${count}d${die}`).join(' + ')
}

// The numbers below come in parts, so the sheet can show how they are made up: total(parts) is the
// number, formula(parts) the explanation. Equipped magic items count (see lib/itemBonuses.ts).

export function proficiencyParts(c: CharacterSheet): BonusPart[] {
  return withBonuses(c, [{ label: `Level ${c.level}`, value: c.proficiency_bonus }], 'proficiency_bonus')
}

// An ability score. c.abilities has the character's own, without items: that is what the form edits.
export function scoreParts(c: CharacterSheet, ability: AbilityKey): BonusPart[] {
  return withBonuses(c, [{ label: 'Base', value: c.abilities[ability] }], ability)
}
export const modifierOf = (c: CharacterSheet, ability: AbilityKey): number => abilityModifier(total(scoreParts(c, ability)))

// A saving throw or skill: ability modifier + proficiency bonus x (0, 1 or 2) + items.
function checkParts(c: CharacterSheet, ability: AbilityKey, level: ProficiencyLevel, ...targets: string[]): BonusPart[] {
  const trained = PROFICIENCY_MULTIPLIER[level] * total(proficiencyParts(c))
  return withBonuses(c, [
    { label: ability.toUpperCase(), value: modifierOf(c, ability) },
    ...(trained ? [{ label: level === 'expert' ? 'Expertise' : 'Proficiency', value: trained }] : []),
  ], ...targets)
}
export const saveParts = (c: CharacterSheet, ability: AbilityKey): BonusPart[] =>
  checkParts(c, ability, saveLevel(c, ability), 'saving_throws')
// A skill is an ability check, so a Luckstone counts for it too.
export const skillParts = (c: CharacterSheet, skill: SkillKey): BonusPart[] =>
  checkParts(c, SKILLS.find((s) => s.key === skill)!.ability, skillLevel(c, skill), skill, 'ability_checks')

// A plain ability check, without a skill.
export const abilityCheckParts = (c: CharacterSheet, ability: AbilityKey): BonusPart[] => checkParts(c, ability, 'none', 'ability_checks')

// Rolling initiative is a Dexterity check, so a Luckstone counts here as well. Class features and
// feats that change it aren't counted yet.
export const initiativeParts = (c: CharacterSheet): BonusPart[] => abilityCheckParts(c, 'dex')

// null when the rules data has no speed for the race.
export function speedParts(c: CharacterSheet): BonusPart[] | null {
  return c.speed === null ? null : withBonuses(c, [{ label: c.race.name, value: c.speed }], 'speed')
}

// AC from what is equipped: the armor's number plus DEX (as much as the armor allows), or
// 10 + DEX without armor. A shield and magic items add their own. Class rules (a Monk's Unarmored
// Defense) aren't counted yet.
export function armorClass(c: CharacterSheet): { value: number; parts: BonusPart[] } {
  const worn = c.items.filter((i) => i.is_equipped && i.armor)
  const armor = worn.find((i) => i.category !== 'shield')
  const shield = worn.find((i) => i.category === 'shield')
  const dex = modifierOf(c, 'dex')
  // Heavy armor ignores DEX completely, so a negative modifier doesn't count either.
  const max = armor?.armor?.max_dex_bonus ?? null
  const fromDex = max === 0 ? 0 : max === null ? dex : Math.min(dex, max)
  const parts = withBonuses(c, [
    ...withBonuses(c, [{ label: armor?.name ?? 'Unarmored', value: armor?.armor?.base_ac ?? 10 }], 'base_ac'),
    ...(fromDex ? [{ label: fromDex < dex ? `DEX, max ${max}` : 'DEX', value: fromDex }] : []),
    ...(shield ? [{ label: shield.name, value: shield.armor?.base_ac ?? 0 }] : []),
  ], 'ac')
  return { value: total(parts), parts }
}

// 10 + the Perception bonus.
export function passivePerceptionParts(c: CharacterSheet): BonusPart[] {
  return [{ label: 'Base', value: 10 }, ...skillParts(c, 'perception')]
}

// Every tool the character is proficient with, by name. The same tool from two places is one row
// that names both.
export function knownTools(grants: ToolGrant[]): { name: string; sources: string[] }[] {
  const tools = new Map<string, Set<string>>()
  for (const g of grants) {
    for (const t of g.tools) tools.set(t.name, (tools.get(t.name) ?? new Set()).add(g.source))
  }
  return [...tools].map(([name, sources]) => ({ name, sources: [...sources] })).sort((a, b) => a.name.localeCompare(b.name))
}

// How many tools are still to be chosen, per source: "Bard: 2".
export function openToolChoices(grants: ToolGrant[]): { source: string; count: number }[] {
  return grants
    .map((g) => ({ source: g.source, count: g.choose === 0 ? 0 : g.choose - g.tools.length }))
    .filter((g) => g.count > 0)
}

export const LANGUAGES: readonly string[] = [
  'Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc',
  'Abyssal', 'Celestial', 'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon',
]

// What the sheet shows: the player's own list once they've set one, until then the race's.
export function spokenLanguages(c: CharacterSheet): string[] {
  return c.languages ?? racialLanguages(c.race_traits)
}

// The languages a race speaks. The rules data only has them as a sentence ("You can speak,
// read, and write Common and Dwarvish. Dwarvish is full of hard consonants..."). Only the first
// sentence is read: the rest describes the language and may name others.
export function racialLanguages(traits: RaceTrait[]): string[] {
  const text = traits.find((t) => t.name === 'Languages')?.description
  if (!text) return []
  const sentence = text.split('.')[0] ?? ''
  const known = LANGUAGES.filter((l) => new RegExp(`\\b${l}\\b`).test(sentence))
  return /language of your choice/i.test(sentence) ? [...known, 'One of your choice'] : known
}
