import api from '@/api/client'
import type { Character, CharacterPayload } from '@/types/character'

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

function toFormData(payload: CharacterPayload): FormData {
  const body = new FormData()
  for (const [key, value] of Object.entries(payload)) {
    if (value === null || value === undefined) continue
    if (value instanceof File) body.append(key, value)
    else if (Array.isArray(value)) value.forEach((item) => body.append(`${key}[]`, String(item)))
    else body.append(key, String(value))
  }
  return body
}
