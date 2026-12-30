import { shallowReactive } from 'vue'
import { fetchCharacterSheet } from '@/api/characters'
import { fetchSpells } from '@/api/spells'
import type { CharacterSheet } from '@/types/character'
import type { Spell, Spellcasting } from '@/types/spells'

// The character sheets and spells of the party, to fill in modifiers in the quick logs. Shared by
// everything on the page and asked for only when needed. Without an answer (offline, or a player
// without a character) the boxes just stay empty: it's a help, not a requirement.

const FRESH = 60_000 // somebody may level up or put on a ring during the session

function cache<T>(fetch: (id: number) => Promise<T>) {
  const values = shallowReactive(new Map<number, T>())
  const asked = new Map<number, number>()
  return (id: number | null | undefined): T | null => {
    if (id == null) return null
    if (Date.now() - (asked.get(id) ?? 0) > FRESH) {
      asked.set(id, Date.now())
      fetch(id).then((value) => values.set(id, value), () => undefined)
    }
    return values.get(id) ?? null // the old one until the new one is here
  }
}

const sheet = cache<CharacterSheet>(fetchCharacterSheet)
const spells = cache<{ casting: Spellcasting; spells: Map<number, Spell> }>(async (id) => {
  const { casting, spells: list } = await fetchSpells(id)
  return { casting, spells: new Map(list.map((s) => [s.id, s])) }
})

export const useSheets = () => ({ sheet, spells })
