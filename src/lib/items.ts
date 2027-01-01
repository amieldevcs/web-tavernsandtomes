import type { CatalogItem, CompendiumItem, ItemBonus, ItemDetails, OwnedItem, Rarity, Slot } from '@/types/inventory'
import type { LootItem } from '@/types/session'
import { ABILITIES, SKILLS } from '@/lib/abilities'

// How items look and read, everywhere in the app.

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Common', uncommon: 'Uncommon', rare: 'Rare', very_rare: 'Very Rare', legendary: 'Legendary',
  artifact: 'Artifact', unique: 'Unique', varies: 'Rarity Varies',
}

type Look = Pick<ItemDetails, 'rarity' | 'tags'>

// The class that colours an item (main.css, .item-*). Consumables are always amber: in a fight
// "I can drink this" matters more than how rare it is. The card still says the rarity in words.
export function itemClass(item: Look): string {
  if (item.tags.includes('consumable')) return 'item-consumable'
  return `item-${item.rarity && item.rarity !== 'varies' ? item.rarity : 'common'}`
}

type Rated = Pick<CatalogItem, 'kind' | 'category' | 'rarity'>

// The same rule as OwnedItem::rarity() on the API: the magic on an item says how rare it is, and
// a plain +1/+2/+3 weapon or shield is uncommon/rare/very rare. Armor is one step rarer.
export function rarityOf(base?: Rated | null, type?: Rated | null, bonus = 0): Rarity | null {
  const known = type?.rarity ?? base?.rarity ?? null
  if (known || !bonus || !base) return known
  const step = bonus - 1 + (base.kind === 'armor' && base.category !== 'shield' ? 1 : 0)
  return (['uncommon', 'rare', 'very_rare', 'legendary'] as const)[step] ?? null
}

// A log line knows an item's name and id; what kind of item it is comes from the compendium.
export function lootLook(item: LootItem, compendium: CatalogItem[]): Pick<ItemDetails, 'name' | 'category' | 'rarity' | 'tags' | 'image_url'> {
  const find = (id?: number | null) => (id ? compendium.find((i) => i.id === id) : undefined)
  const base = find(item.item_id)
  const type = find(item.magic_type_id)
  const category = base?.category ?? type?.category ?? 'gear'
  return {
    name: item.name, category, rarity: rarityOf(base, type, item.bonus), image_url: null,
    tags: ['potion', 'scroll'].includes(category) ? ['consumable'] : [],
  }
}

// Everything about a looted item for its card: the item, the magic on it, and what the log says.
export function lootDetails(loot: LootItem, base: CompendiumItem, type: CompendiumItem | null): ItemDetails & Partial<OwnedItem> {
  return {
    ...base,
    name: loot.name,
    rarity: rarityOf(base, type, loot.bonus),
    is_magical: !!loot.bonus || !!type || base.is_magical,
    requires_attunement: base.requires_attunement || !!type?.requires_attunement,
    attunement_by: type?.attunement_by ?? base.attunement_by,
    description: [type?.description, base.description].filter(Boolean).join('\n\n') || null,
    image_url: type?.image_url ?? base.image_url,
    bonuses: [...base.bonuses, ...(type?.bonuses ?? [])],
    tags: [...new Set([...base.tags, ...(type?.tags ?? [])])],
    // The API adds the +1 to an owned armor's number; here it's still the plain one.
    armor: base.armor && { ...base.armor, base_ac: base.armor.base_ac + (loot.bonus ?? 0) },
    bonus: loot.bonus ?? 0,
    quantity: loot.quantity ?? 1,
    own_value_cp: loot.value_cp ?? null,
  }
}

export const CATEGORY_LABELS: Record<string, string> = {
  weapon: 'Weapon', 'light-armor': 'Light Armor', 'medium-armor': 'Medium Armor', 'heavy-armor': 'Heavy Armor', armor: 'Armor',
  shield: 'Shield', ring: 'Ring', 'wondrous-item': 'Wondrous Item', wand: 'Wand', staff: 'Staff', rod: 'Rod', potion: 'Potion',
  scroll: 'Scroll', ammunition: 'Ammunition', tool: 'Tool', gear: 'Gear',
}

export const SLOT_INFO: Record<Slot, { label: string; icon: string }> = {
  head: { label: 'Head', icon: 'helmet' },
  amulet: { label: 'Amulet', icon: 'gem-pendant' },
  cloak: { label: 'Cloak', icon: 'hood' },
  armor: { label: 'Armour', icon: 'vest' },
  hands: { label: 'Hands', icon: 'hand' },
  belt: { label: 'Belt', icon: 'slash-ring' },
  boots: { label: 'Boots', icon: 'boot-stomp' },
  ring: { label: 'Ring', icon: 'fire-ring' },
  right_hand: { label: 'Right Hand', icon: 'broadsword' },
  left_hand: { label: 'Left Hand', icon: 'shield' },
  utility: { label: 'Utility/Offhand', icon: 'wrench' },
  potion: { label: 'Potion', icon: 'potion' },
}

const CATEGORY_ICONS: Record<string, string> = {
  weapon: 'broadsword', 'light-armor': 'vest', 'medium-armor': 'vest', 'heavy-armor': 'vest', armor: 'vest', shield: 'shield',
  ring: 'fire-ring', 'wondrous-item': 'crystal-ball', wand: 'crystal-wand', staff: 'fairy-wand', rod: 'crystal-wand', potion: 'potion',
  scroll: 'scroll-unfurled', ammunition: 'arrow-cluster', tool: 'gear-hammer',
}

// The more precise ones by name, so an axe doesn't get a sword.
const NAME_ICONS: [RegExp, string][] = [
  [/crossbow/i, 'crossbow'], [/bow\b/i, 'archer'], [/greataxe|battleaxe|handaxe|axe/i, 'axe'], [/dagger|dart/i, 'plain-dagger'],
  [/mace|morningstar|flail/i, 'spiked-mace'], [/hammer|maul/i, 'flat-hammer'], [/spear|javelin|pike|lance/i, 'spear-head'],
  [/halberd|glaive/i, 'halberd'], [/trident/i, 'trident'], [/scythe|sickle/i, 'scythe'], [/whip/i, 'vine-whip'],
  [/boots|slippers/i, 'boot-stomp'], [/helm|hat|circlet|headband/i, 'helmet'], [/crown/i, 'crown'], [/cloak|cape|mantle|robe/i, 'hood'],
  [/gloves|gauntlets|bracers/i, 'hand'], [/amulet|necklace|periapt|medallion/i, 'gem-pendant'],
  [/ruby|gem|diamond|emerald|sapphire|pearl|stone/i, 'gem'], [/gold|coin/i, 'gold-bar'], [/ration|meat/i, 'meat'], [/cheese/i, 'cheese'],
  [/ale|beer/i, 'beer'], [/torch/i, 'torch'], [/candle/i, 'candle'], [/book|tome/i, 'book'], [/key/i, 'key'], [/poison/i, 'poison-cloud'],
  [/acid|flask|vial|oil/i, 'vial'], [/jug|jar|vase/i, 'vase'],
]

// The placeholder for an item without a picture. 'dnd' (GameIcon) when nothing fits better.
export function itemIcon(item: Pick<ItemDetails, 'name' | 'category'>): string {
  if (!['potion', 'scroll', 'shield', 'ring', 'ammunition'].includes(item.category)) {
    const byName = NAME_ICONS.find(([words]) => words.test(item.name))
    if (byName) return byName[1]
  }
  return CATEGORY_ICONS[item.category] ?? 'dnd'
}

const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)

export const BONUS_LABELS: Record<string, string> = {
  ac: 'AC', base_ac: 'base AC', saving_throws: 'saving throws', ability_checks: 'ability checks', proficiency_bonus: 'proficiency bonus',
  max_hp_per_level: 'max HP per level', speed: 'speed', spell_attack: 'spell attack', attack: 'attack', damage: 'damage',
  strength_required: 'Strength needed', stealth_disadvantage: 'stealth disadvantage',
  ...Object.fromEntries(ABILITIES.map((a) => [a.key, a.label])), ...Object.fromEntries(SKILLS.map((s) => [s.key, s.label])),
}

// The choices for a homebrew item (App\Enums\ItemBonusTarget).
export const BONUS_GROUPS = [
  { label: 'Combat', targets: ['ac', 'base_ac', 'saving_throws', 'attack', 'damage', 'spell_attack'] },
  { label: 'Abilities', targets: ABILITIES.map((a) => a.key as string) },
  { label: 'Other', targets: ['ability_checks', 'proficiency_bonus', 'max_hp_per_level', 'speed'] },
  { label: 'Skills', targets: SKILLS.map((s) => s.key as string) },
]

// Armor that lost a drawback. There is no number to it.
export const isRemovedDrawback = (target: string) => target === 'strength_required' || target === 'stealth_disadvantage'

export function bonusText(b: ItemBonus): string {
  const label = BONUS_LABELS[b.target] ?? b.target.replace(/_/g, ' ')
  if (isRemovedDrawback(b.target)) return `no ${label}`
  const text = b.type === 'add' ? `${signed(b.value)} ${label}` : b.type === 'set' ? `${label} ${b.value}` : `${label} at least ${b.value}`
  return b.when?.length ? `${text} (${b.when.map((w) => w.replace(/_/g, ' ')).join(', ')})` : text
}

// "+1 attack & damage", "+1 AC", "+1 saving throws": the short line under a name.
export function bonusLines(item: ItemDetails & { bonus?: number }): string[] {
  const plus = item.bonus
    ? [item.kind === 'armor' ? `+${item.bonus} AC` : `+${item.bonus} attack & damage`]
    : []
  return [...plus, ...item.bonuses.map(bonusText)]
}

export function rangeText(item: Pick<ItemDetails, 'weapon'>): string | null {
  const w = item.weapon
  if (!w) return null
  const feet = (normal?: number | null, long?: number | null) => `${normal}${long ? `/${long}` : ''} ft`
  const thrown = w.throw_range_normal ? `thrown ${feet(w.throw_range_normal, w.throw_range_long)}` : null
  const normal = w.range_normal ? feet(w.range_normal, w.range_long) : w.range_type === 'melee' ? 'Melee' : null
  return [normal, thrown].filter(Boolean).join(', ') || null
}

// What an item does in numbers, for its card and the tooltip of an equipped one.
export function itemFacts(item: ItemDetails & { bonus?: number }): [label: string, value: string][] {
  const { weapon, armor } = item
  const damage = (dice?: string | null) =>
    dice && `${dice}${item.bonus ? ` + ${item.bonus}` : ''} ${weapon?.damage_type?.toLowerCase() ?? ''}`.trim()
  const dex = armor?.max_dex_bonus === 0 ? '' : ` + DEX${armor?.max_dex_bonus ? ` (max ${armor.max_dex_bonus})` : ''}`
  const rows: [string, string | false | null | undefined][] = [
    ['Damage', damage(weapon?.damage_dice)],
    ['Two hands', damage(weapon?.two_handed_damage_dice)],
    ['Range', rangeText(item)],
    ['Properties', weapon?.properties.join(', ')],
    ['Armor Class', armor && (item.category === 'shield' ? `+${armor.base_ac}` : `${armor.base_ac}${dex}`)],
    ['Strength', !!armor?.strength_required && `${armor.strength_required} needed`],
    ['Stealth', !!armor?.stealth_disadvantage && 'Disadvantage'],
  ]
  return rows.filter((r): r is [string, string] => !!r[1])
}

// "Rare Weapon"
export const itemKind = (item: Pick<ItemDetails, 'rarity' | 'category'>) =>
  [item.rarity && RARITY_LABELS[item.rarity], CATEGORY_LABELS[item.category] ?? item.category].filter(Boolean).join(' ')

export const isTwoHanded = (item: Pick<ItemDetails, 'weapon'>) =>
  !!item.weapon?.properties.some((p) => p.toLowerCase() === 'two-handed')

export const isPotion = (item: Pick<ItemDetails, 'category'>) => item.category === 'potion'

// Loot that is only there for what it's worth. Magic ones (Pearl of Power) are kept for what they do.
export const isGem = (item: { name: string; is_magical?: boolean }) =>
  !item.is_magical && /\b(gem(stone)?s?|jewel(ry|s)?|rub(y|ies)|diamonds?|emeralds?|sapphires?|pearls?|opals?|topaz|amethysts?|jade|garnets?|onyx|agates?|amber|(blood|moon)stones?)\b/i.test(item.name)

// Somebody can use one up: drink, eat, read, shoot. Anything else (a gem burnt in a spell) can be
// tagged "consumable" by hand.
export const isUsable = (item: Pick<ItemDetails, 'tags'>) => item.tags.includes('consumable') || item.tags.includes('ammunition')

export const countAttuned = (items: OwnedItem[]) => items.filter((i) => i.is_attuned).length
export const countMagical = (items: OwnedItem[]) => items.filter((i) => i.is_equipped && i.is_magical).length

export const totalQuantity = (items: OwnedItem[]) => items.reduce((sum, i) => sum + i.quantity, 0)

// ---- Search and filters -----------------------------------------------------------------------

export const GROUPS = {
  all: { label: 'Everything', icon: 'd20', test: () => true },
  weapon: { label: 'Weapons', icon: 'crossed-swords', test: (i) => i.kind === 'weapon' },
  armor: { label: 'Armour & Shields', icon: 'shield', test: (i) => i.kind === 'armor' },
  accessory: { label: 'Accessories', icon: 'gem-pendant', test: (i) => i.kind === 'accessory' },
  potion: { label: 'Potions', icon: 'potion', test: isPotion },
  consumable: { label: 'Consumables', icon: 'meat', test: (i) => i.tags.includes('consumable') },
  other: { label: 'Gear & Treasure', icon: 'gem', test: (i) => i.kind === 'other' && !isPotion(i) },
} as const satisfies Record<string, { label: string; icon: string; test: (item: OwnedItem) => boolean }>
export type Group = keyof typeof GROUPS

export interface ItemFilters {
  search: string
  group: Group
  rarity: Rarity | ''
  tag: string
  // 'all', 'party', or a character's id
  owner: 'all' | 'party' | number
  special: '' | 'magical' | 'nonmagical' | 'attunement' | 'equipped'
  sort: 'name' | 'rarity' | 'value' | 'quantity'
}

export const emptyFilters = (): ItemFilters => ({
  search: '', group: 'all', rarity: '', tag: '', owner: 'all', special: '', sort: 'name',
})

const rarityRank = (r: Rarity | null) => ['common', 'uncommon', 'rare', 'very_rare', 'legendary', 'artifact', 'unique'].indexOf(r ?? '')

export const SORTS: Record<ItemFilters['sort'], string> = {
  name: 'Name', rarity: 'Rarest first', value: 'Most valuable first', quantity: 'Largest stack first',
}
export const SORT_LIST = Object.entries(SORTS) as [ItemFilters['sort'], string][]

export function filterItems(items: OwnedItem[], f: ItemFilters): OwnedItem[] {
  // Every word must be somewhere: "sword rare" finds the rare swords.
  const words = f.search.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (i: OwnedItem) => {
    const text = [i.name, i.description, i.note, CATEGORY_LABELS[i.category], i.rarity && RARITY_LABELS[i.rarity], ...i.tags].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  }
  const byName = (a: OwnedItem, b: OwnedItem) => a.name.localeCompare(b.name)
  const sorts: Record<ItemFilters['sort'], (a: OwnedItem, b: OwnedItem) => number> = {
    name: byName,
    rarity: (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || byName(a, b),
    value: (a, b) => (b.own_value_cp ?? 0) - (a.own_value_cp ?? 0) || byName(a, b),
    quantity: (a, b) => b.quantity - a.quantity || byName(a, b),
  }

  return items
    .filter((i) => f.owner === 'all' || (i.character_id ?? 'party') === f.owner)
    .filter(GROUPS[f.group].test)
    .filter((i) => !f.rarity || (i.rarity ?? 'common') === f.rarity)
    .filter((i) => !f.tag || i.tags.includes(f.tag))
    .filter((i) => ({
      '': true, magical: i.is_magical, nonmagical: !i.is_magical, attunement: i.requires_attunement, equipped: i.is_equipped,
    })[f.special])
    .filter(matches)
    .sort(sorts[f.sort])
}

// The list under headings. Every item is in exactly one of these ('consumable' overlaps, so not that).
export function groupItems(items: OwnedItem[]): { label: string; items: OwnedItem[] }[] {
  return (['weapon', 'armor', 'accessory', 'potion', 'other'] as const)
    .map((key) => ({ label: GROUPS[key].label, items: items.filter(GROUPS[key].test) }))
    .filter((g) => g.items.length)
}
