import type { AbilityKey } from '@/types/character'

export type SpellSchool =
  | 'Abjuration' | 'Conjuration' | 'Divination' | 'Enchantment' | 'Evocation' | 'Illusion' | 'Necromancy' | 'Transmutation'

// dice: per level, "3": "8d6". The level is the slot, or for a cantrip the character's.
// "MOD" in it stands for the spellcasting modifier.
export interface SpellDamage { type: string; dice: Record<string, string> }

export interface Spell {
  id: number
  slug: string
  name: string
  level: number // 0 = cantrip
  school: SpellSchool
  casting_time: string
  range: string
  components: string // "V, S, M"
  material: string | null
  duration: string
  concentration: boolean
  ritual: boolean
  damage: SpellDamage[] // healing and temporary hit points too
  save_ability: AbilityKey | null
  save_success: string | null // 'half'
  attack_type: 'melee' | 'ranged' | null
  classes: string[]
  subclasses: string[] // "Fiend (Warlock)"
  description: string | null
  higher_level: string | null
  source: string | null
}

export interface SpellPick { spell_id: number; is_prepared: boolean }
export interface SpellLimit { key: string; label: string; max: number | null; used: number }

// The spellcasting of one class (App\Services\Dnd\ClassCasting).
export interface ClassCasting {
  class: { id: number; slug: string; name: string }
  subclass: { id: number; name: string } | null
  level: number
  starts_at: number
  mode: 'known' | 'prepared' | 'spellbook'
  caster_type: 'full' | 'half' | 'artificer' | 'third' | 'pact'
  ability: AbilityKey
  ability_modifier: number
  proficiency_bonus: number
  save_dc: number
  attack_bonus: number
  max_spell_level: number
  limits: SpellLimit[]
  variants: { chosen: string | null; options: string[] } | null // "arctic", for a land druid
  picks: SpellPick[]
  gained: { spell_id: number; class_level: number }[]
  expanded: number[] // on the list because of the subclass
  options: number[] // what it can still pick from
}

// The slots of one level. used: how many are gone until a rest.
export interface SpellSlots { level: number; total: number; used: number }

export interface Spellcasting {
  character_level: number
  classes: ClassCasting[]
  slots: SpellSlots[]
  pact_slots: SpellSlots | null
}
