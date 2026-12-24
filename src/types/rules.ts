// The global D&D rules data (GET /rules/races and /rules/classes).

export type Ruleset = '2014' | '2024'

// A race the player can pick. Subraces ("Dwarf (Hill)") have their parent's id in parent_id.
export interface RuleRace {
  id: number
  slug: string
  name: string
  parent_id: number | null
}

export interface RuleSubclass {
  id: number
  class_id: number
  slug: string
  name: string
  // null when the rules data has no description yet.
  description: string | null
  // null = same spellcasting as the class; 'third' for Eldritch Knight / Arcane Trickster.
  caster_type: CasterType | null
  spellcasting_ability: string | null
  spell_preparation: 'known' | 'prepared' | null
  source: string | null
}

// Starting items of a class (GET /rules/starting-equipment): take one option of every choice.
export interface StartingItem {
  id: number | null // null = not in the item catalog yet
  slug: string
  name: string
  quantity: number
}

export interface StartingPack {
  slug: string
  name: string
  items: StartingItem[]
}

export interface StartingOption {
  option: string // 'a', 'b'...
  // false = "if proficient", and this race and class aren't.
  allowed: boolean
  gold: number
  items: StartingItem[]
  packs: StartingPack[]
  // Open spots the player fills from a list ("Any martial weapon").
  picks: { label: string; options: { id: number; name: string }[] }[]
}

export interface StartingChoice {
  choice: number
  options: StartingOption[]
}

export interface StartingEquipment {
  choices: StartingChoice[]
  // Everything a player can add when they change a pack.
  packItems: { id: number; name: string }[]
}

export type CasterType = 'full' | 'half' | 'artificer' | 'third' | 'pact' | 'none'

// One feature a class gains at a level. The classes list only carries level 1 features.
export interface RuleClassFeature {
  id: number
  name: string
  level: number
  description: string
}

export interface RuleClass {
  id: number
  slug: string
  name: string
  // null when the rules data has no description yet.
  description: string | null
  hit_die: number
  // The class level at which the subclass is chosen.
  subclass_level: number
  caster_type: CasterType
  spellcasting_ability: string | null
  spell_preparation: 'known' | 'prepared' | null
  source: string | null
  subclasses: RuleSubclass[]
  level_1_features: RuleClassFeature[]
}
