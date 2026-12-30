import api from '@/api/client'
import type { Spell, Spellcasting } from '@/types/spells'

// The spells come with the first request only; a change answers with the new state.
export async function fetchSpells(characterId: number): Promise<{ casting: Spellcasting; spells: Spell[] }> {
  const { data } = await api.get<{ data: Spellcasting; spells: Spell[] }>(`/characters/${characterId}/spells`)
  return { casting: data.data, spells: data.spells }
}

// Learn, write in the spellbook, or prepare. is_prepared only matters for a spellbook.
export async function pickSpell(characterId: number, spellId: number, class_id: number, is_prepared: boolean): Promise<Spellcasting> {
  const { data } = await api.put<{ data: Spellcasting }>(`/characters/${characterId}/spells/${spellId}`, { class_id, is_prepared })
  return data.data
}

export async function dropSpell(characterId: number, spellId: number, class_id: number): Promise<Spellcasting> {
  const { data } = await api.delete<{ data: Spellcasting }>(`/characters/${characterId}/spells/${spellId}`, { params: { class_id } })
  return data.data
}

export const chooseVariant = (characterId: number, class_id: number, variant: string) =>
  api.put(`/characters/${characterId}/spell-variant`, { class_id, variant })

// How many slots of a level are used now. pact: the Warlock's own.
export async function spendSlots(characterId: number, level: number, pact: boolean, used: number): Promise<Spellcasting> {
  const { data } = await api.put<{ data: Spellcasting }>(`/characters/${characterId}/spell-slots`, { level, pact, used })
  return data.data
}

export async function restoreSlots(characterId: number): Promise<Spellcasting> {
  const { data } = await api.delete<{ data: Spellcasting }>(`/characters/${characterId}/spell-slots`)
  return data.data
}
