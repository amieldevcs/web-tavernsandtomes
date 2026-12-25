import type { Coin, CoinCounts } from '@/lib/money'

// Shapes of the inventory API (OwnedItemResource, ItemResource, InventoryController...).

export const SLOTS = [
  'head', 'amulet', 'cloak', 'armor', 'hands', 'belt', 'boots', 'ring', 'right_hand', 'left_hand', 'utility', 'potion',
] as const
export type Slot = (typeof SLOTS)[number]

export const RARITIES = ['common', 'uncommon', 'rare', 'very_rare', 'legendary', 'artifact', 'unique', 'varies'] as const
export type Rarity = (typeof RARITIES)[number]

export type ItemKind = 'weapon' | 'armor' | 'accessory' | 'other'

export interface ItemBonus {
  target: string // 'ac', 'saving_throws', 'str'...
  type: 'add' | 'set' | 'at_least'
  value: number
  max?: number // 'add' never goes above this
  when?: string[]
  weapons?: string[] // only counts for these
}

export interface ArmorStats {
  base_ac: number
  max_dex_bonus: number | null // null = all of DEX counts
  strength_required: number | null
  stealth_disadvantage: boolean
}

export interface WeaponStats {
  weapon_class?: 'simple' | 'martial'
  range_type?: 'melee' | 'ranged'
  damage_dice: string | null
  two_handed_damage_dice: string | null
  damage_type: string | null
  range_normal?: number | null
  range_long?: number | null
  throw_range_normal?: number | null
  throw_range_long?: number | null
  properties: string[]
}

// What the item card shows; an owned item and a compendium item both have it.
export interface ItemDetails {
  name: string
  kind: ItemKind
  category: string // 'light-armor', 'ring', 'potion', 'gear'...
  rarity: Rarity | null
  is_magical: boolean
  requires_attunement: boolean
  attunement_by: string | null
  description: string | null
  image_url: string | null
  weight: number | null
  bonuses: ItemBonus[]
  source: string | null
  tags: string[]
  armor: ArmorStats | null
  weapon: WeaponStats | null
}

export interface OwnedItem extends ItemDetails {
  id: number
  character_id: number | null // null = the party inventory
  item_id: number
  magic_type_id: number | null
  bonus: number // the +1, +2, +3
  quantity: number
  value_cp: number | null // of ONE, in copper
  // Entered by us, usually with the loot. null = value_cp is the price from the rules, which we
  // don't show for now.
  own_value_cp: number | null
  own_tags: string[] // added by hand
  note: string | null
  slot: Slot | null // null = in the bag
  slots: Slot[] // where it can go, the likely one first
  is_equipped: boolean
  is_attuned: boolean
}

export interface InventoryCharacter {
  id: number
  user_id: number
  name: string
  picture_url: string | null
  money_cp: number // what the coins are worth
  coins: CoinCounts
}

export interface ItemLimits {
  potion_pouch: number
  attunement: number
  slots: Record<Slot, number>
}

export interface Inventory {
  items: OwnedItem[]
  characters: InventoryCharacter[]
  party_money_cp: number
  party_coins: CoinCounts
  limits: ItemLimits
  suggested_tags: string[]
}

// ---- Compendium ----------------------------------------------------------------------------

// A row of the pickers.
export interface CatalogItem {
  id: number
  name: string
  kind: ItemKind
  category: string
  rarity: Rarity | null
  is_magical: boolean
  requires_attunement: boolean
  is_magic_type: boolean // needs an item to go on: "Flame Tongue"
  name_pattern: string | null
  cost_cp: number | null
  is_own: boolean // homebrew, or this campaign's version
}

export interface CompendiumItem extends ItemDetails {
  id: number
  is_magic_type: boolean
  cost_cp: number | null
  own_tags: string[]
  equip_slot: Slot | null // where it's worn, chosen by hand; null = automatic
  slots: Slot[]
  origin: 'shared' | 'edited' | 'homebrew'
}

export interface CompendiumPayload {
  item_name: string
  category: string
  rarity: Rarity | null
  is_magical: boolean
  requires_attunement: boolean
  attunement_by: string | null
  description: string | null
  cost_cp: number | null
  weight: number | null
  tags: string[]
  equip_slot: Slot | null
  bonuses: ItemBonus[]
  weapon?: Omit<WeaponStats, 'properties' | 'throw_range_normal' | 'throw_range_long'>
  armor?: ArmorStats
}

// Which item somebody means: chosen in the item picker, or typed (item_id null = new to us).
export interface ItemChoice {
  name: string
  item_id: number | null
  magic_type_id: number | null
  bonus: number
  value_cp: number | null
  is_magical: boolean
  requires_attunement: boolean
}

export interface AddItemPayload extends ItemChoice {
  quantity: number
  character_id: number | null
  tags: string[]
  note: string | null
}

export interface CopyPayload {
  quantity: number
  bonus: number
  value_cp: number | null
  tags: string[]
  note: string | null
}

// ---- Ledger --------------------------------------------------------------------------------

export interface LedgerEntry {
  id: string
  date: string // YYYY-MM-DD
  session_id: string | null
  session_number: number | null
  character_id: number | null // null = the party
  character_name: string | null
  type: 'gained' | 'spent' | 'sold' | 'transfer' | 'exchange'
  amount_cp: number // + in, - out
  coins: CoinCounts // the same; both + and - when a bigger coin was broken, or for an exchange
  items: string | null
  description: string | null
  created_by: string | null
  from_log: boolean // changed through its session log line
}

export interface LedgerPayload {
  character_id: number | null
  amount_cp: number
  coin: Coin // the one it was named in
  items: string | null
  description: string | null
  session_id: string | null
}

export interface TransferPayload {
  from_character_id: number | null
  to_character_id: number | null
  amount_cp: number
  coin: Coin
  description: string | null
  session_id: string | null
}

// `count` coins of one kind for the same worth in another.
export interface ExchangePayload {
  character_id: number | null
  from: Coin
  to: Coin
  count: number
  description: string | null
  session_id: string | null
}
