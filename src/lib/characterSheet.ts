import { abilityModifier, checkBonus, type ProficiencyLevel } from '@/lib/abilities'
import type { AbilityKey, CharacterSheet, RaceTrait, SkillKey } from '@/types/character'

// Numbers and texts the character sheet works out from the character. Pure functions, so the
// 5e rules in here are easy to test (see __tests__/characterSheet.spec.ts).

// The sections of the sheet, in the order of the buttons. `route` is a route name.
export const SHEET_SECTIONS = [
  { route: 'characters', label: 'Character', icon: 'player' },
  { route: 'character-abilities', label: 'Abilities & Skills', icon: 'muscle-up' },
  { route: 'character-equipment', label: 'Equipment & Inventory', icon: 'shield' },
  { route: 'character-features', label: 'Traits & Features', icon: 'dragon' },
  { route: 'character-tools', label: 'Tool Proficiencies', icon: 'anvil' },
  { route: 'character-diary', label: 'Diary', icon: 'quill-ink' },
] as const

// The same sheet opened from the party list (/party/:characterId). No Diary: that is private to
// the character's player, and the API refuses it to everyone else.
export const PARTY_SHEET_SECTIONS = SHEET_SECTIONS
  .filter((s) => s.route !== 'character-diary')
  .map((s) => ({ ...s, route: `party-${s.route}` }))

// The API stores plain lists; expert = in the expertise list, proficient = only in the other.
export function saveLevel(c: CharacterSheet, key: AbilityKey): ProficiencyLevel {
  if (c.saving_throw_expertise.includes(key)) return 'expert'
  return c.saving_throw_proficiencies.includes(key) ? 'proficient' : 'none'
}

export function skillLevel(c: CharacterSheet, key: SkillKey): ProficiencyLevel {
  if (c.skill_expertise.includes(key)) return 'expert'
  return c.skill_proficiencies.includes(key) ? 'proficient' : 'none'
}

// AC without armor: 10 + DEX. Armor, shields and class rules (a Monk's Unarmored Defense)
// come with the equipment section.
export function unarmoredArmorClass(c: CharacterSheet): number {
  return 10 + abilityModifier(c.abilities.dex)
}

// 10 + the Perception bonus.
export function passivePerception(c: CharacterSheet): number {
  return 10 + checkBonus(c.abilities.wis, skillLevel(c, 'perception'), c.proficiency_bonus)
}

const LANGUAGES = [
  'Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc',
  'Abyssal', 'Celestial', 'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon',
]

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
