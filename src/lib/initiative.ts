import type { InitiativeEntry } from '@/types/session'

export interface InitiativeRow extends InitiativeEntry {
  total: number
}

// Initiative order: total = roll + modifier, highest first.
// Ties: higher modifier wins (the usual D&D table rule, since the modifier is DEX), then the
// original order, so the result is stable and predictable.
// Pure function (no Vue, no API) so it's trivial to unit test.
export function sortInitiative(entries: InitiativeEntry[]): InitiativeRow[] {
  return entries
    .map((entry, index) => ({ entry, index, total: entry.roll + (entry.modifier ?? 0) }))
    .sort(
      (a, b) =>
        b.total - a.total || (b.entry.modifier ?? 0) - (a.entry.modifier ?? 0) || a.index - b.index,
    )
    .map(({ entry, total }) => ({ ...entry, total }))
}

// "3 goblins" -> Goblin 1, Goblin 2, Goblin 3. Goes on counting when there are goblins already, so
// nobody gets a name twice. A single one stays without a number: "Strahd".
export function expandEnemies(enemy: InitiativeEntry, count: number, taken: string[]): InitiativeEntry[] {
  const base = enemy.name.trim()
  const used = new Set(taken.map((n) => n.toLowerCase()))
  if (count <= 1 && !used.has(base.toLowerCase())) return [{ ...enemy, name: base }]
  const out: InitiativeEntry[] = []
  for (let n = 1; out.length < Math.max(count, 1); n++) {
    const name = `${base} ${n}`
    if (!used.has(name.toLowerCase())) out.push({ ...enemy, name })
  }
  return out
}
