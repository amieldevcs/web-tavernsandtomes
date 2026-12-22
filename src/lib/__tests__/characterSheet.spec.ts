import { describe, expect, it } from 'vitest'
import { PARTY_SHEET_SECTIONS, SHEET_SECTIONS, classNames, hitDice, knownTools, openToolChoices, passivePerception, racialLanguages, saveLevel, skillLevel, spokenLanguages, unarmoredArmorClass } from '@/lib/characterSheet'
import { sortNotes } from '@/lib/notes'
import type { CharacterNote, CharacterSheet } from '@/types/character'

// Only the fields these functions read.
const character = {
  abilities: { str: 10, dex: 16, con: 10, int: 10, wis: 14, cha: 10 },
  proficiency_bonus: 2,
  saving_throw_proficiencies: ['dex', 'str'],
  saving_throw_expertise: ['dex'],
  skill_proficiencies: ['perception', 'stealth'],
  skill_expertise: ['stealth'],
} as unknown as CharacterSheet

describe('character sheet numbers', () => {
  it('reads proficiency levels from the API lists', () => {
    expect([saveLevel(character, 'dex'), saveLevel(character, 'str'), saveLevel(character, 'con')])
      .toEqual(['proficient', 'proficient', 'none']) // no expertise in saves, even if stored
    expect([skillLevel(character, 'stealth'), skillLevel(character, 'perception'), skillLevel(character, 'arcana')])
      .toEqual(['expert', 'proficient', 'none'])
  })

  it('works out armor class and passive perception', () => {
    expect(unarmoredArmorClass(character)).toBe(13) // 10 + DEX 3
    expect(passivePerception(character)).toBe(14) // 10 + WIS 2 + proficiency 2
  })
})

describe('tools', () => {
  const grant = (source: string, choose: number, ...names: string[]) =>
    ({ id: 1, source, choose, options: [], tools: names.map((name, id) => ({ id, name })) })
  const grants = [grant('Dwarf', 1), grant('Rogue', 0, "Thieves' Tools"), grant('Artificer', 0, "Tinker's Tools", "Thieves' Tools"), grant('Bard', 3, 'Lute')]

  it('lists each tool once with everything that gives it', () => {
    expect(knownTools(grants)).toEqual([
      { name: 'Lute', sources: ['Bard'] },
      { name: "Thieves' Tools", sources: ['Rogue', 'Artificer'] },
      { name: "Tinker's Tools", sources: ['Artificer'] },
    ])
  })
  it('counts what is still to be chosen', () => {
    expect(openToolChoices(grants)).toEqual([{ source: 'Dwarf', count: 1 }, { source: 'Bard', count: 2 }])
  })
})

describe('party sheet sections', () => {
  it('is every section except the private diary', () => {
    expect(PARTY_SHEET_SECTIONS.map((s) => s.label)).toEqual(SHEET_SECTIONS.map((s) => s.label).filter((l) => l !== 'Diary'))
  })
})

describe('racialLanguages', () => {
  const languages = (description: string) => racialLanguages([{ name: 'Languages', description }])

  it('only reads the first sentence', () => {
    expect(languages('You can speak, read, and write Common and Orc. It is written in the Dwarvish script.'))
      .toEqual(['Common', 'Orc'])
  })
  it('keeps the free choice', () => {
    expect(languages('You can speak, read, and write Common, Elvish, and one extra language of your choice.'))
      .toEqual(['Common', 'Elvish', 'One of your choice'])
  })
  it('is empty without a Languages trait', () => {
    expect(racialLanguages([])).toEqual([])
  })
})

describe('classes', () => {
  const sheet = (...classes: [string, number, number][]) =>
    ({ classes: classes.map(([name, level, hit_die]) => ({ name, level, hit_die })) }) as unknown as CharacterSheet
  const multi = sheet(['Paladin', 3, 10], ['Wizard', 2, 6])

  it('names them, with levels only when there are several', () => {
    expect(classNames(sheet(['Paladin', 3, 10]), true)).toBe('Paladin')
    expect(classNames(multi)).toBe('Paladin / Wizard')
    expect(classNames(multi, true)).toBe('Paladin 3 / Wizard 2')
  })
  it('pools hit dice of the same size', () => {
    expect(hitDice(multi)).toBe('3d10 + 2d6')
    expect(hitDice(sheet(['Paladin', 3, 10], ['Fighter', 2, 10]))).toBe('5d10')
  })
})

describe('spokenLanguages', () => {
  const race_traits = [{ name: 'Languages', description: 'You can speak Common and Orc.' }]
  const sheet = (languages: string[] | null) => ({ languages, race_traits }) as unknown as CharacterSheet

  it('follows the race until the player sets their own', () => {
    expect(spokenLanguages(sheet(null))).toEqual(['Common', 'Orc'])
    expect(spokenLanguages(sheet(['Draconic']))).toEqual(['Draconic'])
    expect(spokenLanguages(sheet([]))).toEqual([])
  })
})

describe('sortNotes', () => {
  it('puts the newest day first and keeps the order within a day', () => {
    const note = (id: string, entry_date: string) => ({ id, entry_date }) as CharacterNote
    const sorted = sortNotes([note('a', '2026-12-01'), note('b', '2026-12-21'), note('c', '2026-12-21')])
    expect(sorted.map((n) => n.id)).toEqual(['b', 'c', 'a'])
  })
})
