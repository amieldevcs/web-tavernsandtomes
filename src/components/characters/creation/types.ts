import type { CharacterPayload } from '@/types/character'
import type { FieldErrors } from '@/lib/error'
import type { StartingDraft } from '@/lib/startingEquipment'

// The form while it's being filled in. Same shape as the API payload, except that the
// biography is a plain string ('' = empty, null on submit) and the picks can be null while
// nothing is chosen yet.
export type CharacterForm = Omit<CharacterPayload, 'character_biography' | 'race_id' | 'class_id' | 'subclass_id' | 'starting_equipment'> & {
  starting_equipment: StartingDraft[]
  character_biography: string
  race_id: number | null
  class_id: number | null
  subclass_id: number | null
}

// Every step component receives the errors to show (client checks + API 422s).
export type StepErrors = FieldErrors
