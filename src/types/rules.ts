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
  // null = same spellcasting as the class; 'third' for Eldritch Knight / Arcane Trickster.
  caster_type: string | null
}

export interface RuleClass {
  id: number
  slug: string
  name: string
  hit_die: number
  // The class level at which the subclass is chosen.
  subclass_level: number
  caster_type: 'full' | 'half' | 'artificer' | 'third' | 'pact' | 'none'
  spellcasting_ability: string | null
  spell_preparation: 'known' | 'prepared' | null
  subclasses: RuleSubclass[]
}
