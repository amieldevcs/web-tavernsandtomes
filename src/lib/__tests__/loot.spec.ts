import { describe, expect, it } from 'vitest'
import { lootFates } from '@/lib/loot'
import type { EventDetails, SessionEvent } from '@/types/session'

const event = (id: string, log_action: string, details: EventDetails) => ({ id, log_action, details }) as SessionEvent
const gem = (quantity = 1) => [{ name: 'Gem', item_id: 1, quantity }]

describe('lootFates', () => {
  const found = event('a', 'looted', { loot: gem(3) }) // in the party inventory
  const fate = (...later: SessionEvent[]) => lootFates([found, ...later]).get('a-0')

  it('stays as it is while nobody touches it', () => {
    expect(fate()).toEqual({ gone: false, text: '' })
  })

  it('is gone when all of it was given away, also to an NPC', () => {
    expect(fate(event('b', 'gave', { items: gem(3), to_character: 4, to_name: 'Elowen' }))).toEqual({ gone: true, text: 'Given to Elowen' })
    expect(fate(event('b', 'gave', { items: gem(3), to_npc: 'Volo' }))).toEqual({ gone: true, text: 'Given to Volo' })
  })

  it('says how much of it is gone when only a part is', () => {
    expect(fate(event('b', 'sold', { items: gem(1) }), event('c', 'used', { items: gem(1) }))).toEqual({ gone: false, text: '1 sold, 1 used' })
  })

  it('follows it from hand to hand, and back', () => {
    const toElowen = event('b', 'gave', { items: gem(3), to_character: 4, to_name: 'Elowen' })
    expect(fate(toElowen, event('c', 'sold', { items: gem(3), from_character: 4 }))).toEqual({ gone: true, text: 'Sold' })
    expect(fate(toElowen, event('c', 'gave', { items: gem(3), from_character: 4, to_name: 'Party' }))).toEqual({ gone: false, text: '' })
  })

  it('leaves the same item of somebody else, and another bonus, alone', () => {
    expect(fate(event('b', 'sold', { items: gem(3), from_character: 9 }))?.gone).toBe(false)
    expect(fate(event('b', 'sold', { items: [{ ...gem(3)[0]!, bonus: 1 }] }))?.gone).toBe(false)
  })
})
