import type { SessionEvent } from '@/types/session'

// Pure helpers for the session log. Kept out of components so they are easy to test and
// so the "rules" live in one place (they mirror GameSession::partyGold()/lootTotals() in Laravel).

// Gold carried in + every gold_delta in the log. Computed locally so the header updates the
// moment a line is added, without re-downloading the session.
export function computePartyGold(start: number, events: SessionEvent[]): number {
  return events.reduce((sum, event) => sum + (event.details?.gold_delta ?? 0), start)
}

// Loot added up by item name, case-insensitively, keeping the first spelling seen.
export function aggregateLoot(events: SessionEvent[]): { name: string; quantity: number }[] {
  const totals = new Map<string, { name: string; quantity: number }>()
  for (const event of events) {
    for (const item of event.details?.loot ?? []) {
      const name = item.name.trim()
      if (!name) continue
      const key = name.toLowerCase()
      const entry = totals.get(key) ?? { name, quantity: 0 }
      entry.quantity += item.quantity ?? 1
      totals.set(key, entry)
    }
  }
  return [...totals.values()]
}

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

// Splits a line's details into the two parts the log row shows:
//   highlight = the "thing" next to the action badge (destination, items, spell, target…)
//   parts     = the smaller detail line under it (roll, pass/fail, damage, gold…)
// e.g. Gor'thar — [Attack] Goblin boss / "d20 14 (+3) = 17 · 7 dmg"
export function describeEvent(event: Pick<SessionEvent, 'details'>): { highlight: string; parts: string[] } {
  const d = event.details ?? {}

  const loot = d.loot?.length
    ? d.loot.map((i) => `${i.quantity && i.quantity > 1 ? `${i.quantity}× ` : ''}${i.name}`).join(', ')
    : ''
  const spell = d.spell?.name
    ? `${d.spell.name}${d.spell.level ? ` (lvl ${d.spell.level})` : d.spell.level === 0 ? ' (cantrip)' : ''}`
    : ''

  // First one that exists wins; it is not repeated in the detail line.
  const candidates: [string, string][] = [
    ['destination', d.destination ?? ''],
    ['loot', loot],
    ['spell', spell],
    ['target', d.target ?? ''],
    ['status', d.status ?? ''],
    ['purpose', d.roll?.purpose ?? ''],
  ]
  const [usedKey, highlight] = candidates.find(([, text]) => text) ?? ['', '']
  const shown = (key: string) => key !== usedKey

  const parts: string[] = []
  if (shown('spell') && spell) parts.push(spell)
  if (shown('target') && d.target) parts.push(`→ ${d.target}`)
  if (shown('purpose') && d.roll?.purpose) parts.push(d.roll.purpose)
  if (d.roll && d.roll.result != null) {
    const mod = d.roll.modifier ?? 0
    const total = mod ? ` (${signed(mod)}) = ${d.roll.result + mod}` : ''
    parts.push(`${d.roll.die ?? 'roll'} ${d.roll.result}${total}`)
  }
  if (d.roll?.success != null) parts.push(d.roll.success ? 'Passed' : 'Failed')
  if (d.damage != null) parts.push(`${d.damage} dmg`)
  if (shown('status') && d.status) parts.push(d.status)
  if (d.items_used?.length) parts.push(`used ${d.items_used.join(', ')}`)
  if (shown('loot') && loot) parts.push(loot)
  if (d.gold_delta) parts.push(`${signed(d.gold_delta)} gp`)
  if (d.recipient) parts.push(`received by ${d.recipient}`)

  return { highlight, parts }
}

// "attack" -> "Attack", "cast_spell" -> "Cast spell"
export function humanizeAction(action: string): string {
  const text = action.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// "14:32" from an ISO timestamp, or '' if missing.
export function formatTime(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}
