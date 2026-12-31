import { WHOLE_PARTY } from '@/lib/characters'
import type { LootItem, SessionEvent } from '@/types/session'

// Where the loot of a session is now, read from the log: a line about a gem that was looted, and a
// later one that gives it away. Nothing is stored, so deleting the second line un-strikes the gem.
//
// Only the log is known here. An item moved on the Inventory page doesn't show.

export interface LootFate {
  gone: boolean // nothing of it is left with whoever got it first
  text: string // "Given to Volo", "2 sold, 1 used"; '' = all still there
}

type Place = { holder: number | null } | { out: string }
interface Piece { place: Place; name: string; quantity: number }
interface Lot { key: string; item: LootItem; home: number | null; pieces: Piece[] }

const isSame = (a: LootItem, b: LootItem) =>
  // The id when both have one: the name of the same item can be typed differently.
  (a.item_id && b.item_id ? a.item_id === b.item_id : a.name.toLowerCase() === b.name.toLowerCase()) &&
  (a.magic_type_id ?? null) === (b.magic_type_id ?? null) && (a.bonus ?? 0) === (b.bonus ?? 0)

export const lootKey = (event: Pick<SessionEvent, 'id'>, index: number) => `${event.id}-${index}`

export function lootFates(events: SessionEvent[]): Map<string, LootFate> {
  const lots: Lot[] = []

  for (const event of events) {
    const d = event.details
    d?.loot?.forEach((item, i) => {
      const home = d.to_character ?? null
      lots.push({ key: lootKey(event, i), item, home, pieces: [{ place: { holder: home }, name: '', quantity: item.quantity ?? 1 }] })
    })

    for (const item of d?.items ?? []) {
      const from = d?.from_character ?? null
      const [place, name]: [Place, string] =
        event.log_action !== 'gave' ? [{ out: event.log_action }, event.log_action === 'sold' ? 'Sold' : 'Used']
        : d?.to_npc ? [{ out: `npc:${d.to_npc}` }, `Given to ${d.to_npc}`]
        : [{ holder: d?.to_character ?? null }, `Given to ${d?.to_character == null ? 'the party' : (d.to_name ?? WHOLE_PARTY)}`]

      let left = item.quantity ?? 1
      for (const lot of lots.filter((l) => isSame(l.item, item))) {
        for (const piece of lot.pieces.slice()) { // a copy: what moves is added to the list
          if (!left || !('holder' in piece.place) || piece.place.holder !== from) continue
          const moved = Math.min(left, piece.quantity)
          left -= moved
          piece.quantity -= moved
          lot.pieces.push({ place, name, quantity: moved })
        }
        lot.pieces = lot.pieces.filter((p) => p.quantity)
      }
    }
  }

  return new Map(lots.map((lot) => {
    const away = lot.pieces.filter((p) => !('holder' in p.place) || p.place.holder !== lot.home)
    const counts = new Map<string, number>()
    for (const p of away) counts.set(p.name, (counts.get(p.name) ?? 0) + p.quantity)
    const gone = away.length === lot.pieces.length
    // One place for all of it needs no number.
    const text = [...counts].map(([name, n]) => (gone && counts.size === 1 ? name : `${n} ${name.charAt(0).toLowerCase()}${name.slice(1)}`)).join(', ')
    return [lot.key, { gone, text }]
  }))
}
