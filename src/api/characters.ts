import api from '@/api/client'
import type {
  Character,
  CharacterNote,
  CharacterNotePayload,
  CharacterPayload,
  CharacterSheet,
  CharacterUpdate,
} from '@/types/character'

// Creates the logged-in user's character in a campaign (one per campaign; a second
// attempt answers 422 on character_name).
//
// Sent as multipart/form-data because it can carry the two images. In form-data:
// - lists are repeated keys with [] (skill_proficiencies[]=stealth&skill_proficiencies[]=...),
//   and an empty list is simply left out (the API reads "missing" as []),
// - null values are left out too (the API reads "missing" as null),
// - numbers become strings (the API's "integer" rule accepts numeric strings).
// We don't set Content-Type ourselves: the browser adds it with the multipart boundary.
export async function createCharacter(
  campaignId: string,
  payload: CharacterPayload,
): Promise<Character> {
  const { data } = await api.post<{ data: Character }>(
    `/campaigns/${campaignId}/characters`,
    toFormData(payload),
  )
  return data.data
}

function toFormData(payload: object): FormData {
  const body = new FormData()
  for (const [key, value] of Object.entries(payload)) {
    if (value === null || value === undefined) continue
    if (value instanceof File) body.append(key, value)
    else if (Array.isArray(value)) value.forEach((item) => body.append(`${key}[]`, String(item)))
    else body.append(key, String(value))
  }
  return body
}

// The whole character sheet. Any member of the character's campaign may read it.
export async function fetchCharacterSheet(characterId: number): Promise<CharacterSheet> {
  const { data } = await api.get<{ data: CharacterSheet }>(`/characters/${characterId}`)
  return data.data
}

// Changes part of the character (its own player only) and returns the whole new sheet: one change
// moves other numbers, e.g. a new level brings features and a higher proficiency bonus.
export async function updateCharacter(characterId: number, changes: CharacterUpdate): Promise<CharacterSheet> {
  const { data } = await api.patch<{ data: CharacterSheet }>(`/characters/${characterId}`, changes)
  return data.data
}

// Replaces the pictures that are given; null leaves that one as it is.
export async function updatePictures(
  characterId: number,
  pictures: Pick<CharacterPayload, 'character_image' | 'profile_picture'>,
): Promise<CharacterSheet> {
  const { data } = await api.post<{ data: CharacterSheet }>(`/characters/${characterId}/pictures`, toFormData(pictures))
  return data.data
}

// ---- Diary (only the character's own player gets these; everyone else a 403) -------------

export async function fetchNotes(characterId: number): Promise<CharacterNote[]> {
  const { data } = await api.get<{ data: CharacterNote[] }>(`/characters/${characterId}/notes`)
  return data.data
}

export async function createNote(characterId: number, payload: CharacterNotePayload): Promise<CharacterNote> {
  const { data } = await api.post<{ data: CharacterNote }>(`/characters/${characterId}/notes`, payload)
  return data.data
}

export async function updateNote(
  characterId: number,
  noteId: string,
  payload: Partial<CharacterNotePayload>,
): Promise<CharacterNote> {
  const { data } = await api.patch<{ data: CharacterNote }>(`/characters/${characterId}/notes/${noteId}`, payload)
  return data.data
}

export async function deleteNote(characterId: number, noteId: string): Promise<void> {
  await api.delete(`/characters/${characterId}/notes/${noteId}`)
}
