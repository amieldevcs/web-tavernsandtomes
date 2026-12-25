import type { CharacterItem } from '@/types/character'
import type { ItemLimits } from '@/types/inventory'

// An owned item for tests; only say what matters.
export const ownedItem = (over: Partial<CharacterItem> = {}): CharacterItem => ({
  id: 1, character_id: 5, item_id: 1, magic_type_id: null, bonus: 0, name: 'Rope', kind: 'other', category: 'gear', rarity: null,
  is_magical: false, requires_attunement: false, attunement_by: null, description: null, image_url: null, weight: null, bonuses: [], source: null,
  tags: [], armor: null, weapon: null, quantity: 1, value_cp: null, own_value_cp: null, own_tags: [], note: null,
  slot: null, slots: ['utility'], is_equipped: false, is_attuned: false, is_proficient: null, ...over,
})

export const limits: ItemLimits = {
  potion_pouch: 5, attunement: 3,
  slots: { head: 1, amulet: 1, cloak: 1, armor: 1, hands: 1, belt: 1, boots: 1, ring: 3, right_hand: 1, left_hand: 1, utility: 3, potion: 3 },
}
