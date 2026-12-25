import type { ArmorStats, CompendiumItem, CompendiumPayload, ItemBonus, Slot, WeaponStats } from '@/types/inventory'

// The part of an item form that says what kind of equipment it is: type, where it's worn, its
// weapon or armor numbers, and its bonuses. Shared by the homebrew form and Add Item
// (EquipmentFields.vue + BonusEditor.vue).

// A number field is '' while it's empty.
type Num = number | ''
export type BonusRow = Omit<ItemBonus, 'value'> & { value: Num }

export interface EquipmentForm {
  category: string
  equip_slot: Slot | null // null = automatic
  weapon: {
    weapon_class: 'simple' | 'martial'
    range_type: 'melee' | 'ranged'
    damage_dice: string
    two_handed_damage_dice: string
    damage_type: string
    range_normal: Num
    range_long: Num
  }
  armor: { base_ac: Num; max_dex_bonus: Num; strength_required: Num; stealth_disadvantage: boolean }
  bonuses: BonusRow[]
}

export const blankEquipment = (category = 'wondrous-item'): EquipmentForm => ({
  category,
  equip_slot: null,
  weapon: { weapon_class: 'simple', range_type: 'melee', damage_dice: '', two_handed_damage_dice: '', damage_type: '', range_normal: '', range_long: '' },
  armor: { base_ac: 10, max_dex_bonus: '', strength_required: '', stealth_disadvantage: false },
  bonuses: [],
})

export function equipmentFrom(i: CompendiumItem): EquipmentForm {
  const w: Partial<WeaponStats> = i.weapon ?? {}
  const a: Partial<ArmorStats> = i.armor ?? {}
  return {
    category: i.category,
    equip_slot: i.equip_slot,
    weapon: {
      weapon_class: w.weapon_class ?? 'simple', range_type: w.range_type ?? 'melee', damage_dice: w.damage_dice ?? '',
      two_handed_damage_dice: w.two_handed_damage_dice ?? '', damage_type: w.damage_type ?? '',
      range_normal: w.range_normal ?? '', range_long: w.range_long ?? '',
    },
    armor: {
      base_ac: a.base_ac ?? (i.category === 'shield' ? 2 : 10), max_dex_bonus: a.max_dex_bonus ?? '',
      strength_required: a.strength_required ?? '', stealth_disadvantage: a.stealth_disadvantage ?? false,
    },
    bonuses: i.bonuses.map((b) => ({ ...b })), // a copy: typing must not change the item itself
  }
}

export const isWeaponCategory = (category: string) => category === 'weapon'
export const isArmorCategory = (category: string) => ['light-armor', 'medium-armor', 'heavy-armor', 'shield'].includes(category)

// The rest has one place to go (Inventory::slotsFor on the API), so there's nothing to choose.
export const canChooseSlot = (category: string) =>
  !isWeaponCategory(category) && !isArmorCategory(category) && !['armor', 'ring', 'potion'].includes(category)

const orNull = <T,>(value: T | ''): T | null => (value === '' ? null : value)

// hasStats false = a magic type: the item it's on has the numbers and the place.
export function equipmentPayload(f: EquipmentForm, hasStats = true): Pick<CompendiumPayload, 'category' | 'equip_slot' | 'bonuses' | 'weapon' | 'armor'> {
  return {
    category: f.category,
    equip_slot: hasStats && canChooseSlot(f.category) ? f.equip_slot : null,
    bonuses: f.bonuses.map((b) => ({ ...b, value: Number(b.value) })),
    ...(hasStats && isWeaponCategory(f.category) && {
      weapon: {
        ...f.weapon, damage_dice: f.weapon.damage_dice.trim() || null, two_handed_damage_dice: f.weapon.two_handed_damage_dice.trim() || null,
        damage_type: f.weapon.damage_type || null, range_normal: orNull(f.weapon.range_normal), range_long: orNull(f.weapon.range_long),
      },
    }),
    ...(hasStats && isArmorCategory(f.category) && {
      armor: {
        base_ac: Number(f.armor.base_ac), max_dex_bonus: orNull(f.armor.max_dex_bonus), strength_required: orNull(f.armor.strength_required),
        stealth_disadvantage: f.armor.stealth_disadvantage,
      },
    }),
  }
}

// What's wrong with it, or ''.
export const equipmentError = (f: EquipmentForm): string => (f.bonuses.some((b) => b.value === '') ? 'Give every bonus a number, or remove it.' : '')
