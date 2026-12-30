import { sortInitiative, type InitiativeRow } from '@/lib/initiative'
import type { SessionEvent } from '@/types/session'

// Combat has no table of its own: it is READ from the log.
//   combat/combat_start  -> combat begins (round 1, carries details.initiative)
//   combat/next_round    -> round = that line's round
//   combat/combat_end    -> combat is over
// Because it's derived, deleting or reordering lines can never leave a "stuck" combat.
export const COMBAT_START = 'combat_start'
export const COMBAT_END = 'combat_end'
export const NEXT_ROUND = 'next_round'
//   combat/effect_end    -> a spell that lasted stopped early (details.spell.name, log_characters)
export const EFFECT_END = 'effect_end'

export interface CombatState {
  active: boolean
  round: number
  initiative: InitiativeRow[]
  startId: string | null // the line that holds the initiative, to add somebody who joins later
}

export function deriveCombat(events: SessionEvent[]): CombatState {
  const none: CombatState = { active: false, round: 0, initiative: [], startId: null }
  let state = none

  for (const event of events) {
    if (event.log_type !== 'combat') continue

    if (event.log_action === COMBAT_START) {
      state = { active: true, round: event.round ?? 1, initiative: sortInitiative(event.details?.initiative ?? []), startId: event.id }
    } else if (event.log_action === COMBAT_END) {
      state = none
    } else if (state.active && event.log_action === NEXT_ROUND && event.round) {
      state = { ...state, round: Math.max(state.round, event.round) }
    }
  }

  return state
}

// ---- Spells that last -------------------------------------------------------------------------

export interface ActiveEffect {
  key: string
  name: string
  caster: string | null
  targets: string | null
  concentration: boolean
  roundsLeft: number | null // null = nobody said how long
}

// The spells still working in this fight. Also read from the log, so nothing can get stuck:
//   - it lasts `rounds` rounds from the round it was cast in
//   - somebody can concentrate on one spell only, so the next one ends the first (PHB, "Concentration")
//   - an "effect ended" line stops it early
// Only what was cast since the fight began: before that nobody counts rounds.
export function activeEffects(events: SessionEvent[]): ActiveEffect[] {
  const combat = deriveCombat(events)
  if (!combat.active) return []

  let running: (ActiveEffect & { since: number; rounds: number | null })[] = []
  const start = events.findIndex((e) => e.id === combat.startId)
  for (const event of events.slice(start + 1)) {
    const { spell, save, roll, target } = event.details ?? {}
    if (!spell) continue
    const caster = event.log_characters
    if (event.log_action === EFFECT_END) {
      running = running.filter((e) => e.name !== spell.name || e.caster !== caster)
      continue
    }
    if (event.log_action !== 'cast_spell') continue
    if (spell.concentration) running = running.filter((e) => !e.concentration || e.caster !== caster)
    // It lasts, and it worked. (Concentrating on a new spell ends the old one even if it failed.)
    const lasts = spell.effect === 'buff' || spell.concentration || !!spell.rounds
    if (!lasts || save?.success || roll?.success === false) continue
    running.push({
      key: event.id, name: spell.name, caster, targets: target ?? null, concentration: !!spell.concentration,
      roundsLeft: null, since: event.round ?? 1, rounds: spell.rounds ?? null,
    })
  }

  return running
    .map(({ since, rounds, ...e }) => ({ ...e, roundsLeft: rounds === null ? null : since + rounds - combat.round }))
    .filter((e) => e.roundsLeft === null || e.roundsLeft > 0)
}
