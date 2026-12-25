import type { LootItem, SessionEvent } from '@/types/session'
import { WHOLE_PARTY } from '@/lib/characters'
import { formatChange } from '@/lib/money'

// Pure helpers for the session log. Kept out of components so they are easy to test and
// so the "rules" live in one place (they mirror GameSession::partyCopper() in Laravel).

// Gold carried in + every gold_delta of the party's purse in the log (a character's own gold is
// not the party's). Computed locally so the header updates the moment a line is added, without
// re-downloading the session. Rounded to copper: 0.1 + 0.2 is 0.30000000000000004 in a computer.
export function computePartyGold(start: number, events: SessionEvent[]): number {
  const sum = events.reduce((total, { details: d }) => total + (d?.gold_character == null ? (d?.gold_delta ?? 0) : 0), start)
  return Math.round(sum * 100) / 100
}

export const timesText = (item: LootItem) => (item.quantity && item.quantity > 1 ? `${item.quantity}× ` : '')
const itemList = (rows: LootItem[] | undefined) => (rows ?? []).map((i) => timesText(i) + i.name).join(', ')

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
//   items     = the same, one by one, when the highlight is items (each has its rarity's colour)
//   suffix    = the rest of that sentence: " at Goblin for 20 dmg"
//   parts     = the smaller detail line under it (who got it…)
//   gold      = money gained or spent, green or red at the end of that line
//   roll      = the dice roll, drawn on its own line (see describeRoll)
// e.g. Gor'thar — [Attack] Goblin for 35 dmg
//      Elowen — [Cast Spell] Fireball (lvl 3) at Goblin for 20 dmg
export function describeEvent(event: Pick<SessionEvent, 'details'> & Partial<Pick<SessionEvent, 'log_action' | 'log_characters'>>): {
  highlight: string
  items: LootItem[]
  suffix: string
  parts: string[]
  gold: { text: string; spent: boolean } | null
  roll: RollLine | null
} {
  const d = event.details ?? {}

  const rows = d.loot?.length ? d.loot : (d.items ?? [])
  const loot = itemList(rows)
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
  // Where items came from and went. Not when it says nothing new: "Elowen used a potion · from
  // Elowen", "Party looted a gem · to the party inventory".
  const place = (name: string) => (name === WHOLE_PARTY ? 'the party inventory' : name)
  if (d.items?.length && d.from_name && d.from_name !== event.log_characters) parts.push(`from ${place(d.from_name)}`)
  if ((d.loot?.length || event.log_action === 'gave') && d.to_name && d.to_name !== event.log_characters) parts.push(`to ${place(d.to_name)}`)
  if (d.recipient) parts.push(`received by ${d.recipient}`)

  const gold = d.gold_delta
    ? { text: `${formatChange(Math.round(d.gold_delta * 100), d.gold_coin)}${d.gold_name ? ` (${d.gold_name})` : ''}`, spent: d.gold_delta < 0 }
    : null

  return { highlight, items: usedKey === 'loot' ? rows : [], suffix, parts, gold, roll: describeRoll(event) }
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
