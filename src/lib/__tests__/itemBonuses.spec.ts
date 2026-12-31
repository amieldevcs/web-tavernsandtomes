import { describe, expect, it } from 'vitest'
import { armorClass, initiativeParts, passivePerceptionParts, proficiencyParts, saveParts, scoreParts, skillParts, speedParts } from '@/lib/characterSheet'
import { formula, idleBonuses, total, withoutBonuses } from '@/lib/itemBonuses'
import type { CharacterItem, CharacterSheet } from '@/types/character'
import type { ItemBonus } from '@/types/inventory'

const item = (name: string, bonuses: Partial<ItemBonus>[], more: object = {}) =>
  ({ name, category: 'ring', is_equipped: true, requires_attunement: false, is_attuned: false, armor: null, bonuses, ...more }) as unknown as CharacterItem
const hero = (...items: CharacterItem[]) => ({
  level: 5, proficiency_bonus: 3, alignment: 'Lawful Good', race: { id: 1, name: 'Dwarf' }, speed: 25, classes: [{ name: 'Fighter' }],
  abilities: { str: 16, dex: 14, con: 18, int: 10, wis: 12, cha: 8 },
  saving_throw_proficiencies: ['str'], skill_proficiencies: ['athletics', 'perception'], skill_expertise: ['athletics'], items,
}) as unknown as CharacterSheet

const add = (target: string, value: number, more: object = {}) => ({ target, type: 'add' as const, value, ...more })
const plate = item('Dwarven Plate', [add('ac', 2)], { category: 'heavy-armor', armor: { base_ac: 18, max_dex_bonus: 0 } })
const shield = item('Shield', [], { category: 'shield', armor: { base_ac: 2, max_dex_bonus: 0 } })
const ring = item('Ring of Protection', [add('ac', 1), add('saving_throws', 1)], { requires_attunement: true, is_attuned: true })

describe('magic item bonuses', () => {
  it('add to AC and saving throws', () => {
    expect(formula(armorClass(hero(shield, ring)).parts)).toBe('Unarmored (10) + DEX (2) + Shield (2) + Ring of Protection (1)')
    expect(formula(saveParts(hero(ring), 'dex'))).toBe('DEX (2) + Ring of Protection (1)')
  })

  it('are part of the armor that has them', () => {
    expect(formula(armorClass(hero(plate)).parts)).toBe('Dwarven Plate (20)')
  })

  it('need the item to be equipped, and attuned if it asks for that', () => {
    const loose = { ...ring, is_attuned: false }
    expect(armorClass(hero(loose)).value).toBe(12)
    expect(idleBonuses(hero(loose), ['ac'])).toEqual(['Ring of Protection: +1 AC, needs attunement'])
    expect(idleBonuses(hero(ring), ['ac'])).toEqual([])
    const packed = { ...ring, is_equipped: false }
    expect(armorClass(hero(packed)).value).toBe(12)
    expect(idleBonuses(hero(packed), ['ac'])).toEqual([])
  })

  it("don't add up for two items with the same name", () => {
    expect(armorClass(hero(ring, { ...ring })).value).toBe(13)
  })

  it('only count when their conditions are met', () => {
    const bracers = item('Bracers of Defense', [add('ac', 2, { when: ['no_armor', 'no_shield'] })])
    expect(armorClass(hero(bracers)).value).toBe(14)
    expect(armorClass(hero(bracers, shield)).value).toBe(14) // the shield's 2, not the bracers'
    expect(idleBonuses(hero(bracers, shield), ['ac'])).toHaveLength(1)

    const robe = item('Robe of the Archmagi', [{ target: 'base_ac', type: 'set', value: 15, when: ['no_armor'] }])
    expect(formula(armorClass(hero(robe)).parts)).toBe('Robe of the Archmagi (15) + DEX (2)')

    const talisman = (when: string[]) => hero(item('Talisman', [add('ac', 5, { when })]))
    expect(armorClass(talisman(['good_alignment'])).value).toBe(17)
    expect(armorClass(talisman(['evil_alignment'])).value).toBe(12)
    expect(armorClass(talisman(['cleric_or_paladin'])).value).toBe(12)
    expect(armorClass(talisman(['something_new'])).value).toBe(12)
  })

  it('change ability scores, and everything that uses them', () => {
    const belt = item('Belt of Giant Strength', [{ target: 'str', type: 'at_least', value: 21 }])
    expect(formula(scoreParts(hero(belt), 'str'))).toBe('Belt of Giant Strength (21)')
    expect(formula(skillParts(hero(belt), 'athletics'))).toBe('STR (5) + Expertise (6)')
    const weak = item('Gauntlets', [{ target: 'str', type: 'at_least', value: 14 }])
    expect(formula(scoreParts(hero(weak), 'str'))).toBe('Base (16)') // already higher
  })

  it('can be left out, keeping the armor itself', () => {
    expect(armorClass(withoutBonuses(hero(plate, shield, ring))).value).toBe(20)
    expect(total(saveParts(withoutBonuses(hero(ring)), 'dex'))).toBe(2)
  })

  it('stop at their maximum, without lowering a higher score', () => {
    const stone = (max: number) => hero(item('Stone', [add('con', 4, { max })]))
    expect(total(scoreParts(stone(20), 'con'))).toBe(20)
    expect(total(scoreParts(stone(16), 'con'))).toBe(18)
  })

  it('change speed, proficiency and every check', () => {
    const c = hero(item('Boots', [{ target: 'speed', type: 'at_least', value: 30 }]), item('Mastery', [add('proficiency_bonus', 1)]), item('Luckstone', [add('ability_checks', 1)]))
    expect(formula(speedParts(c)!)).toBe('Boots (30)')
    expect(formula(proficiencyParts(c))).toBe('Level 5 (3) + Mastery (1)')
    expect(formula(passivePerceptionParts(c))).toBe('Base (10) + WIS (1) + Proficiency (4) + Luckstone (1)')
    expect(formula(initiativeParts(c))).toBe('DEX (2) + Luckstone (1)') // no proficiency
    expect(speedParts({ ...c, speed: null })).toBeNull()
  })
})
