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

// A dice roll, ready to show as:  🎲 Perception Roll: 15 (+2 = 17): Passed
export interface RollLine {
  purpose: string | null // "Perception"; null = just "Roll"
  die: string | null // "d20"
  result: number | null // the number on the die
  modifier: number // 0 when none
  total: number | null // result + modifier
  success: boolean | null // pass / fail; null = not said
  natural: 1 | 20 | null // a natural 1 or 20 on a d20 (or a roll with no die given)
}

export function describeRoll(event: Pick<SessionEvent, 'details'>): RollLine | null {
  const roll = event.details?.roll
  if (!roll) return null

  const result = roll.result ?? null
  const modifier = roll.modifier ?? 0
  const isD20 = !roll.die || roll.die === 'd20'
  return {
    purpose: roll.purpose?.trim() || null,
    die: roll.die ?? null,
    result,
    modifier,
    total: result === null ? null : result + modifier,
    success: roll.success ?? null,
    natural: isD20 && (result === 1 || result === 20) ? result : null,
  }
}

// Splits a line's details into what the log row shows:
//   highlight = the "thing" next to the action badge (destination, items, spell, target…)
//   suffix    = the rest of that sentence: " at Goblin for 20 dmg"
//   parts     = the smaller detail line under it (gold, recipient…)
//   roll      = the dice roll, drawn on its own line (see describeRoll)
// e.g. Gor'thar — [Attack] Goblin for 35 dmg
//      Elowen — [Cast Spell] Fireball (lvl 3) at Goblin for 20 dmg
export function describeEvent(event: Pick<SessionEvent, 'details'>): {
  highlight: string
  suffix: string
  parts: string[]
  roll: RollLine | null
} {
  const d = event.details ?? {}

  const loot = d.loot?.length
    ? d.loot.map((i) => `${i.quantity && i.quantity > 1 ? `${i.quantity}× ` : ''}${i.name}`).join(', ')
    : ''
  const spell = d.spell?.name
    ? `${d.spell.name}${d.spell.level ? ` (lvl ${d.spell.level})` : d.spell.level === 0 ? ' (cantrip)' : ''}`
    : ''

  // First one that exists wins; it is not repeated in the detail line.
  // (A roll's purpose is not here: it is part of the roll line.)
  const candidates: [string, string][] = [
    ['destination', d.destination ?? ''],
    ['loot', loot],
    ['spell', spell],
    ['target', d.target ?? ''],
    ['status', d.status ?? ''],
  ]
  const [usedKey, highlight] = candidates.find(([, text]) => text) ?? ['', '']

  // Combat lines read as one sentence: "<spell> at <target> for <n> dmg" / "<target> for <n> dmg".
  const sentence = ['spell', 'target', 'status'].includes(usedKey)
  const targetInSentence = sentence && usedKey === 'spell' && !!d.target
  const damageInSentence = sentence && d.damage != null
  let suffix = ''
  if (targetInSentence) suffix += ` at ${d.target}`
  if (damageInSentence) suffix += ` for ${d.damage} dmg`

  const shown = (key: string) => key !== usedKey
  const parts: string[] = []
  if (shown('spell') && spell) parts.push(spell)
  if (shown('target') && !targetInSentence && d.target) parts.push(`→ ${d.target}`)
  if (!damageInSentence && d.damage != null) parts.push(`${d.damage} dmg`)
  if (shown('status') && d.status) parts.push(d.status)
  if (d.items_used?.length) parts.push(`used ${d.items_used.join(', ')}`)
  if (shown('loot') && loot) parts.push(loot)
  if (d.gold_delta) parts.push(`${signed(d.gold_delta)} gp`)
  if (d.recipient) parts.push(`received by ${d.recipient}`)

  return { highlight, suffix, parts, roll: describeRoll(event) }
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
