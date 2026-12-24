// Short ability keys, shared by the API (abilities, saving_throw_proficiencies) and the UI.
export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'

export type SkillKey =
  | 'acrobatics' | 'animal_handling' | 'arcana' | 'athletics' | 'deception' | 'history'
  | 'insight' | 'intimidation' | 'investigation' | 'medicine' | 'nature' | 'perception'
  | 'performance' | 'persuasion' | 'religion' | 'sleight_of_hand' | 'stealth' | 'survival'

// What POST /campaigns/{id}/characters accepts. Scores are sent as one column each
// (strength, dexterity...), matching the characters table.
export interface CharacterPayload {
  character_name: string
  // Ids from the rules tables (GET /rules/races, /rules/classes), not free text.
  race_id: number
  alignment: string
  character_biography: string | null
  class_id: number
  subclass_id: number | null
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  saving_throw_proficiencies: AbilityKey[]
  // Saving throws with expertise (double proficiency). Each one is also in saving_throw_proficiencies.
  saving_throw_expertise: AbilityKey[]
  skill_proficiencies: SkillKey[]
  // Skills with expertise (double proficiency). Each one is also in skill_proficiencies.
  skill_expertise: SkillKey[]
  // Answers for the starting items; empty = choose later on the sheet.
  starting_equipment: StartingAnswer[]
  // Step 5. Optional; sent as files in a multipart request (see api/characters.ts).
  character_image: File | null
  profile_picture: File | null
}

// The chosen option of one starting item choice, with an item id for each open pick.
export interface StartingAnswer {
  choice: number
  option: string
  picks: number[]
  // Only the packs whose contents the player changed.
  packs: { slug: string; items: { id: number; quantity: number }[] }[]
}

// The scores and proficiencies: what the Skills step and the sheet's Abilities section edit.
export type AbilitiesForm = Pick<
  CharacterPayload,
  | 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma'
  | 'saving_throw_proficiencies' | 'saving_throw_expertise' | 'skill_proficiencies' | 'skill_expertise'
>

// What PATCH /characters/{id} accepts. Only the fields sent are changed.
export interface CharacterUpdate extends Partial<AbilitiesForm> {
  race_id?: number
  alignment?: string
  languages?: string[] | null
  class_id?: number
  subclass_id?: number | null
  // The TOTAL level; what the multiclasses don't use belongs to the starting class.
  level?: number
  // null = back to the standard average.
  max_hit_points?: number | null
  // The complete list of picks for each grant sent.
  tool_choices?: { grant_id: number; item_ids: number[] }[]
  // Every extra class as one complete list ([] = back to a single class).
  multiclasses?: { class_id: number; subclass_id: number | null; level: number }[]
}

// How the API returns a linked rules row: the id plus the name to display.
export interface NamedRef {
  id: number
  name: string
}

// CharacterResource on the Laravel side.
export interface Character {
  id: number
  user_id: number
  campaign_id: string | null
  character_name: string
  race: NamedRef
  alignment: string
  // null = not set by the player; the sheet then shows the race's own (see spokenLanguages).
  languages: string[] | null
  character_biography: string | null
  character_class: NamedRef
  subclass: NamedRef | null
  level: number
  abilities: Record<AbilityKey, number>
  // Worked out by the API from the level, so it can't be edited.
  proficiency_bonus: number
  saving_throw_proficiencies: AbilityKey[]
  // Saving throws with expertise (double proficiency). Each one is also in saving_throw_proficiencies.
  saving_throw_expertise: AbilityKey[]
  skill_proficiencies: SkillKey[]
  // Skills with expertise (double proficiency). Each one is also in skill_proficiencies.
  skill_expertise: SkillKey[]
  // Full URLs for <img src>, null when no picture was uploaded.
  character_image_url: string | null
  profile_picture_url: string | null
  created_at: string | null
}

export interface RaceTrait {
  name: string
  description: string
}

export interface ClassFeature {
  name: string
  level: number // the class level it's gained at
  class_name: string
  source: 'class' | 'subclass'
  description: string
}

// One class of the character with its own level.
export interface ClassLevel {
  id: number
  name: string
  subclass: NamedRef | null
  level: number
  hit_die: number
}

export interface Tool {
  id: number | null // null = not in the item catalog yet
  name: string
}

// Tools from one race or class. choose 0 = `tools` is fixed; otherwise the player picks that many
// from `options`, and `tools` has the picks so far.
export interface ToolGrant {
  id: number
  source: string // "Bard", "Dwarf"
  choose: number
  tools: Tool[]
  options: { id: number; name: string }[]
}

// One thing the character is trained with ("Light armor", "Simple weapons", "Warhammer") and the
// races and classes that give it.
export interface EquipmentProficiency {
  key: string
  name: string
  sources: string[]
}

// Something the character owns.
export interface CharacterItem {
  id: number
  name: string
  kind: 'weapon' | 'armor' | 'accessory' | 'other'
  category: string // 'light-armor', 'shield', 'gear'...
  description: string | null
  quantity: number
  is_equipped: boolean
  // null = proficiency doesn't apply (rope).
  is_proficient: boolean | null
  // max_dex_bonus null = all of DEX counts. A shield's base_ac is added instead of set.
  armor: { base_ac: number; max_dex_bonus: number | null; strength_required: number | null; stealth_disadvantage: boolean } | null
  weapon: { damage_dice: string | null; two_handed_damage_dice: string | null; damage_type: string | null; properties: string[] } | null
}

// CharacterSheetResource (GET /characters/{id}): the character plus what only the sheet needs.
export interface CharacterSheet extends Character {
  // null when the rules data has no value for this race.
  speed: number | null
  // The maximum the player entered, or the standard average until then. `highest` is the limit
  // for entering it: every hit die at its best roll plus constitution. null = no hit die known.
  max_hit_points: number | null
  highest_hit_points: number | null
  // The starting class first (same as character_class), then the multiclasses. Their levels
  // add up to `level`.
  classes: ClassLevel[]
  // Where the tool proficiencies come from: race first, then class by class.
  tool_grants: ToolGrant[]
  // Worked out by the API from the race, classes and subclasses, so it can't be edited.
  equipment_proficiencies: { armor: EquipmentProficiency[]; weapons: EquipmentProficiency[] }
  gold: number
  items: CharacterItem[]
  race_traits: RaceTrait[]
  // Features gained so far, class by class, lowest level first.
  class_features: ClassFeature[]
}

export type NoteColor = 'crimson' | 'amber' | 'forest' | 'azure' | 'violet' | 'slate'

// One diary entry. color null = no ribbon.
export interface CharacterNote {
  id: string
  title: string
  body: string | null
  color: NoteColor | null
  entry_date: string // YYYY-MM-DD
}

export type CharacterNotePayload = Omit<CharacterNote, 'id'>
