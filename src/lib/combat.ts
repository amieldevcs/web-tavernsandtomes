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

export interface CombatState {
  active: boolean
  round: number
  initiative: InitiativeRow[]
}

export function deriveCombat(events: SessionEvent[]): CombatState {
  let state: CombatState = { active: false, round: 0, initiative: [] }

  for (const event of events) {
    if (event.log_type !== 'combat') continue

    if (event.log_action === COMBAT_START) {
      state = { active: true, round: event.round ?? 1, initiative: sortInitiative(event.details?.initiative ?? []) }
    } else if (event.log_action === COMBAT_END) {
      state = { active: false, round: 0, initiative: [] }
    } else if (state.active && event.log_action === NEXT_ROUND && event.round) {
      state = { ...state, round: Math.max(state.round, event.round) }
    }
  }

  return state
}
