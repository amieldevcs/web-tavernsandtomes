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
