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
  proficiency_bonus: number
  saving_throw_proficiencies: AbilityKey[]
  // Saving throws with expertise (double proficiency). Each one is also in saving_throw_proficiencies.
  saving_throw_expertise: AbilityKey[]
  skill_proficiencies: SkillKey[]
  // Skills with expertise (double proficiency). Each one is also in skill_proficiencies.
  skill_expertise: SkillKey[]
  // Step 5. Optional; sent as files in a multipart request (see api/characters.ts).
  character_image: File | null
  profile_picture: File | null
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
  character_biography: string | null
  character_class: NamedRef
  subclass: NamedRef | null
  abilities: Record<AbilityKey, number>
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
