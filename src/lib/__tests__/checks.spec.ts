import { expect, it } from 'vitest'
import { attackOutcome, castableSpells, concentrationDc, durationRounds, loggedAttacks, outcomeAgainst, spellDice, spellEffect } from '@/lib/checks'
import { readMoney } from '@/lib/money'
import { rollFrom } from '@/lib/rolls'
import type { SessionEvent } from '@/types/session'
import type { ClassCasting, Spell, Spellcasting } from '@/types/spells'

const spell = (over: Partial<Spell>) => ({ id: 1, name: 'X', level: 1, ritual: false, damage: [], save_ability: null, attack_type: null, duration: 'Instantaneous', ...over }) as Spell

it('decides against a DC by the total; a natural 20 is nothing special on a check', () => {
  expect(outcomeAgainst(rollFrom(10, 5), '15')).toBe('pass')
  expect(outcomeAgainst(rollFrom(20, 0), '25')).toBe('fail')
  expect(outcomeAgainst(rollFrom(10, 5), '')).toBe('')
})

it('an attack: natural 20 is a critical hit, natural 1 a miss, the rest is up to the DM', () => {
  expect([20, 1, 15].map((n) => attackOutcome(rollFrom(n, 5)))).toEqual(['crit', 'fail', ''])
  expect(attackOutcome(rollFrom(null, null, 20))).toBe('') // only a total
})

it('knows what a spell does', () => {
  expect(spellEffect(spell({ damage: [{ type: 'fire', dice: {} }], save_ability: 'dex' }))).toBe('damage')
  expect(spellEffect(spell({ damage: [{ type: 'healing', dice: {} }] }))).toBe('healing')
  expect(spellEffect(spell({ duration: 'Up to 1 minute' }))).toBe('buff') // Bless
  expect(spellEffect(spell({ duration: 'Up to 1 minute', save_ability: 'wis' }))).toBe('other') // Hold Person
  expect(spellEffect(spell({}))).toBe('other')
  const hp = (type: string) => spellEffect(spell({ damage: [{ type, dice: {} }], duration: '1 minute' }))
  expect(['temp hp', 'extra max hp', 'hit points affected'].map(hp)).toEqual(['buff', 'buff', 'other']) // False Life, Aid, Sleep
  expect(['1 round', 'Up to 1 minute', '8 hours', 'Until dispelled'].map((duration) => durationRounds({ duration }))).toEqual([1, 10, 4800, null])
})

it('only counts dice that always do damage', () => {
  const toll = spell({ level: 0, damage: [{ type: 'necrotic', dice: { 1: '1d8' } }, { type: 'necrotic if already hurt', dice: { 1: '1d12' } }] })
  const strike = spell({ level: 5, damage: [{ type: 'fire', dice: { 5: '4d6' } }, { type: 'radiant', dice: { 5: '4d6' } }] })
  const [data, casting] = [{ character_level: 3, slots: [], pact_slots: null } as unknown as Spellcasting, { ability_modifier: 2 } as ClassCasting]
  expect(spellDice(toll, data, casting, 0)).toEqual({ dice: '1d8', type: 'necrotic' })
  expect(spellDice(strike, data, casting, 5)).toEqual({ dice: '4d6 + 4d6', type: 'fire and radiant' })
})

it('offers what is ready first; a wizard casts rituals from the book', () => {
  const list = [spell({ id: 1, name: 'Fireball', level: 3 }), spell({ id: 2, name: 'Alarm', ritual: true }), spell({ id: 3, name: 'Sleep' })]
  const casting = { mode: 'spellbook', gained: [], picks: [{ spell_id: 2, is_prepared: false }, { spell_id: 3, is_prepared: false }, { spell_id: 1, is_prepared: true }], options: [] } as unknown as ClassCasting
  const found = castableSpells({ classes: [casting] } as unknown as Spellcasting, new Map(list.map((s) => [s.id, s])))
  expect(found.map((f) => [f.spell.name, f.ready])).toEqual([['Alarm', true], ['Fireball', true], ['Sleep', false]])
})

it('a monster is offered what its kind attacked with before', () => {
  const events = [{ log_action: 'attack', log_characters: 'Goblin 1', details: { weapon: 'Scimitar', roll: { modifier: 4 }, damage_roll: { dice: '1d6', modifier: 2, type: 'slashing' } } }] as SessionEvent[]
  expect(loggedAttacks(events, 'Goblin 2')).toEqual([{ name: 'Scimitar', attack: 4, dice: '1d6', modifier: 2, type: 'slashing' }])
  expect(loggedAttacks(events, 'Orc')).toEqual([])
})

it('concentration: 10, or half the damage when that is more', () => {
  expect([5, 21, 40].map(concentrationDc)).toEqual([10, 10, 20])
})

it('reads money as people type it', () => {
  expect(readMoney('15 sp')).toEqual({ amount: '15', coin: 'sp' })
  expect(readMoney('2,5PP')).toEqual({ amount: '2.5', coin: 'pp' })
  expect(readMoney('-5')).toEqual({ amount: '-5', coin: null })
  expect(readMoney('15 g')).toEqual({ amount: '15', coin: null })
  expect(readMoney('abc')).toBeNull()
})
