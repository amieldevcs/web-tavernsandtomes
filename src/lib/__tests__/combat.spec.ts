import { describe, expect, it } from 'vitest'
import { activeEffects, deriveCombat } from '@/lib/combat'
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

describe('activeEffects', () => {
  const start = () => line({ log_action: 'combat_start', round: 1, details: { initiative: [] } })
  const cast = (name: string, spell = {}, over: Partial<SessionEvent> = {}) =>
    line({ log_action: 'cast_spell', log_characters: 'Elowen', round: 1, details: { spell: { name, effect: 'buff', ...spell } }, ...over })
  const round = (n: number) => line({ log_action: 'next_round', round: n })
  const names = (events: SessionEvent[]) => activeEffects(events).map((e) => e.name)

  it('counts the rounds down and drops what is over', () => {
    const events = [start(), cast('Shield', { rounds: 2 })]
    expect(activeEffects(events)[0]).toMatchObject({ name: 'Shield', roundsLeft: 2 })
    expect(activeEffects([...events, round(2)])[0]).toMatchObject({ roundsLeft: 1 })
    expect(names([...events, round(2), round(3)])).toEqual([])
  })

  it('one concentration spell per caster, others keep theirs', () => {
    const bless = cast('Bless', { concentration: true })
    const haste = cast('Haste', { concentration: true }, { log_characters: 'Thistle' })
    expect(names([start(), bless, haste, cast('Fly', { concentration: true })])).toEqual(['Haste', 'Fly'])
    expect(names([start(), bless, cast('Mage Armor')])).toEqual(['Bless', 'Mage Armor'])
  })

  it('stops early with an effect_end line, and with the fight', () => {
    const events = [start(), cast('Bless', { concentration: true })]
    expect(names([...events, line({ log_action: 'effect_end', log_characters: 'Elowen', details: { spell: { name: 'Bless' } } })])).toEqual([])
    expect(names([...events, line({ log_action: 'combat_end' })])).toEqual([])
  })

  it('a resisted spell never starts, but it still ends the old concentration', () => {
    const hold = cast('Hold Person', { effect: 'other', concentration: true }, {
      details: { spell: { name: 'Hold Person', effect: 'other', concentration: true }, save: { success: true } },
    })
    expect(names([start(), cast('Bless', { concentration: true }), hold])).toEqual([])
  })
})
