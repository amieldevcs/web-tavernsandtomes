import { describe, expect, it } from 'vitest'
import { deriveCombat } from '@/lib/combat'
import type { SessionEvent } from '@/types/session'

let n = 0
const line = (over: Partial<SessionEvent>): SessionEvent => ({
  id: String(++n), session_id: 's', position: n, log_type: 'combat', log_action: 'attack',
  log_characters: null, note: null, round: null, details: null, logged_at: null, created_at: null, ...over,
})

describe('deriveCombat', () => {
  it('is inactive with no combat lines', () => {
    expect(deriveCombat([line({ log_type: 'general', log_action: 'note' })]).active).toBe(false)
  })

  it('starts at round 1 with the sorted initiative and follows next_round', () => {
    const state = deriveCombat([
      line({ log_action: 'combat_start', round: 1, details: { initiative: [{ name: 'A', roll: 3 }, { name: 'B', roll: 9 }] } }),
      line({ log_action: 'attack', round: 1 }),
      line({ log_action: 'next_round', round: 2 }),
    ])
    expect(state.active).toBe(true)
    expect(state.round).toBe(2)
    expect(state.initiative.map((r) => r.name)).toEqual(['B', 'A'])
  })

  it('ends on combat_end', () => {
    expect(deriveCombat([line({ log_action: 'combat_start', round: 1 }), line({ log_action: 'combat_end' })]).active).toBe(false)
  })
})
