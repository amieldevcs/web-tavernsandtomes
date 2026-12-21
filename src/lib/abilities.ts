import type { AbilityKey, CharacterPayload, SkillKey } from '@/types/character'

// The six abilities in sheet order. `column` is the API field holding the score.
export const ABILITIES = [
  { key: 'str', label: 'Strength', column: 'strength' },
  { key: 'dex', label: 'Dexterity', column: 'dexterity' },
  { key: 'con', label: 'Constitution', column: 'constitution' },
  { key: 'int', label: 'Intelligence', column: 'intelligence' },
  { key: 'wis', label: 'Wisdom', column: 'wisdom' },
  { key: 'cha', label: 'Charisma', column: 'charisma' },
] as const satisfies readonly { key: AbilityKey; label: string; column: keyof CharacterPayload }[]

// Readable on parchment, one hue per ability so the eye finds a block quickly. Shared by
// character creation and the character sheet.
export const ABILITY_COLORS: Record<AbilityKey, string> = {
  str: '#B83A2C',
  dex: '#3E7B2C',
  con: '#A57202',
  int: '#2D5FA6',
  wis: '#6E4A9E',
  cha: '#A3456F',
}

export type AbilityColumn = (typeof ABILITIES)[number]['column']

// The 18 skills and the ability each one uses (same list as App\Enums\Skill).
export const SKILLS: readonly { key: SkillKey; label: string; ability: AbilityKey }[] = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dex' },
  { key: 'animal_handling', label: 'Animal Handling', ability: 'wis' },
  { key: 'arcana', label: 'Arcana', ability: 'int' },
  { key: 'athletics', label: 'Athletics', ability: 'str' },
  { key: 'deception', label: 'Deception', ability: 'cha' },
  { key: 'history', label: 'History', ability: 'int' },
  { key: 'insight', label: 'Insight', ability: 'wis' },
  { key: 'intimidation', label: 'Intimidation', ability: 'cha' },
  { key: 'investigation', label: 'Investigation', ability: 'int' },
  { key: 'medicine', label: 'Medicine', ability: 'wis' },
  { key: 'nature', label: 'Nature', ability: 'int' },
  { key: 'perception', label: 'Perception', ability: 'wis' },
  { key: 'performance', label: 'Performance', ability: 'cha' },
  { key: 'persuasion', label: 'Persuasion', ability: 'cha' },
  { key: 'religion', label: 'Religion', ability: 'int' },
  { key: 'sleight_of_hand', label: 'Sleight of Hand', ability: 'dex' },
  { key: 'stealth', label: 'Stealth', ability: 'dex' },
  { key: 'survival', label: 'Survival', ability: 'wis' },
]

export const ALIGNMENTS = [
  'Lawful Good', 'Neutral Good', 'Chaotic Good',
  'Lawful Neutral', 'True Neutral', 'Chaotic Neutral',
  'Lawful Evil', 'Neutral Evil', 'Chaotic Evil',
] as const

// 5e rule: modifier = floor((score - 10) / 2). 10 -> +0, 15 -> +2, 8 -> -1.
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

// "+2", "+0", "-1" as printed on a sheet.
export function formatModifier(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

// How trained a character is in a saving throw or skill. 'expert' adds the proficiency
// bonus twice (for saving throws that's a table/homebrew option, not a core rule).
export type ProficiencyLevel = 'none' | 'proficient' | 'expert'

export const PROFICIENCY_MULTIPLIER: Record<ProficiencyLevel, number> = {
  none: 0,
  proficient: 1,
  expert: 2,
}

// Saving throw or skill bonus: ability modifier + proficiency bonus x (0, 1 or 2).
export function checkBonus(score: number, level: ProficiencyLevel, proficiencyBonus: number): number {
  return abilityModifier(score) + PROFICIENCY_MULTIPLIER[level] * proficiencyBonus
}

// Proficiency bonus comes from the character's level (5e table: +2 at 1-4, +3 at 5-8,
// ... +6 at 17-20), so players never type it. New characters are level 1.
export const STARTING_LEVEL = 1
export const MAX_LEVEL = 20
export function proficiencyBonusForLevel(level: number): number {
  const clamped = Math.min(20, Math.max(1, Math.floor(level)))
  return 2 + Math.floor((clamped - 1) / 4)
}

// Ability score limits for character creation (same as StoreCharacterRequest on the API).
export const SCORE_MIN = 5
export const SCORE_MAX = 25
export const SCORE_DEFAULT = 10
// On the sheet a score may use the rulebook's full range: magic items and curses go further than
// creation does (same as UpdateCharacterRequest on the API).
export const SHEET_SCORE_MIN = 1
export const SHEET_SCORE_MAX = 30
