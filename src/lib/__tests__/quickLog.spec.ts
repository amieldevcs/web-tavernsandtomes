import { describe, expect, it } from 'vitest'
import {
  buildPayload,
  emptyForm,
  eventLook,
  fieldsFor,
  formFromEvent,
  groupErrors,
  isMiss,
  kindOfEvent,
  previewEvent,
  restPayload,
  validateForm,
  PURPOSE_OPTIONS,
} from '@/lib/quickLog'
import { describeEvent, describeRoll } from '@/lib/sessionLog'
import type { SessionEvent } from '@/types/session'

const saved = (over: Partial<SessionEvent>): SessionEvent => ({
  id: '1',
  session_id: 's',
  position: 1,
  log_type: 'general',
  log_action: 'story',
  log_characters: null,
  note: null,
  round: null,
  details: null,
  logged_at: null,
  created_at: null,
  ...over,
})

describe('fieldsFor', () => {
  it('adds "Received by" only for crafted loot', () => {
    expect(fieldsFor('loot', 'looted')).toEqual(['items', 'gold'])
    expect(fieldsFor('loot', 'crafted')).toEqual(['items', 'gold', 'recipient'])
  })
})

describe('buildPayload', () => {
  it('travel with no character is logged for the whole party', () => {
    const form = { ...emptyForm('travel'), action: 'teleported', destination: ' Waterdeep ', note: 'Via the portal' }
    expect(buildPayload(form)).toEqual({
      log_type: 'exploration',
      log_action: 'teleported',
      log_characters: 'Party',
      note: 'Via the portal',
      round: null,
      details: { destination: 'Waterdeep' },
    })
  })

  it('purchased gold is stored negative; crafted defaults the recipient to the party', () => {
    const bought = { ...emptyForm('loot'), action: 'purchased', items: [{ name: 'Rope', quantity: '2' }], gold: '5' }
    expect(buildPayload(bought).details).toEqual({ loot: [{ name: 'Rope', quantity: 2 }], gold_delta: -5 })

    const crafted = { ...emptyForm('loot'), action: 'crafted', character: 'Elowen', items: [{ name: 'Longsword', quantity: '1' }] }
    expect(buildPayload(crafted).details).toEqual({ loot: [{ name: 'Longsword', quantity: 1 }], recipient: 'Party' })
  })

  it('a value typed into a hidden field is not sent', () => {
    // "Received by" was set while on Crafted, then the action changed to Looted.
    const form = { ...emptyForm('loot'), action: 'looted', recipient: 'Elowen', items: [{ name: 'Gem', quantity: '1' }] }
    expect(buildPayload(form).details).toEqual({ loot: [{ name: 'Gem', quantity: 1 }] })
  })

  it('skill check keeps purpose and pass/fail on the roll', () => {
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth', rollResult: '12', rollModifier: '4', outcome: 'fail' as const }
    expect(buildPayload(form).details).toEqual({
      roll: { die: 'd20', result: 12, modifier: 4, purpose: 'Stealth', success: false },
    })
  })

  it('accepts numbers from <input type="number"> (Vue v-model gives numbers, not strings)', () => {
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth' }
    Object.assign(form, { rollResult: 12, rollModifier: 3 }) // what v-model actually stores
    expect(() => validateForm(form)).not.toThrow()
    expect(buildPayload(form).details?.roll).toMatchObject({ result: 12, modifier: 3 })
  })

  it('in combat every line is a combat line with the round', () => {
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Athletics' }
    const payload = buildPayload(form, { combat: true, round: 3 })
    expect(payload.log_type).toBe('combat')
    expect(payload.round).toBe(3)
  })

  it('story notes have no character', () => {
    const form = { ...emptyForm('story'), character: 'Elowen', note: 'The bridge collapsed.' }
    expect(buildPayload(form)).toMatchObject({ log_action: 'story', log_characters: null, note: 'The bridge collapsed.', details: null })
  })
})

describe('validateForm', () => {
  it('asks for the required parts of each quick log', () => {
    expect(validateForm(emptyForm('travel'))).toEqual({ destination: 'Where did the party go?' })
    expect(validateForm(emptyForm('story'))).toEqual({ note: 'Write what happened.' })
    expect(Object.keys(validateForm(emptyForm('skill_check')))).toEqual(['character', 'purpose'])
    expect(validateForm({ ...emptyForm('loot'), gold: '10' })).toEqual({}) // gold alone is fine
  })
})

describe('formFromEvent', () => {
  it('round-trips a crafted loot line', () => {
    const form = { ...emptyForm('loot'), action: 'crafted', character: 'Brannoc', items: [{ name: 'Shield', quantity: '1' }], gold: '20', recipient: 'Sylvara', note: 'At the forge' }
    const payload = buildPayload(form)
    const back = formFromEvent(saved({ ...payload, log_characters: payload.log_characters ?? null, note: payload.note ?? null, details: payload.details ?? null }))
    expect(back).toEqual(form)
  })

  it('turns "Party" back into "nobody picked"', () => {
    const back = formFromEvent(saved({ log_type: 'exploration', log_action: 'arrived', log_characters: 'Party', details: { destination: 'Neverwinter' } }))
    expect(back?.character).toBe('')
    expect(back?.destination).toBe('Neverwinter')
  })

  it('returns null for lines the quick logs did not write', () => {
    expect(formFromEvent(saved({ log_action: 'combat_start', log_type: 'combat' }))).toBeNull()
    expect(kindOfEvent({ log_action: 'campaign_started' })).toBeNull()
  })
})

describe('log line display', () => {
  it('uses the action label and highlights the destination', () => {
    const event = saved({ log_type: 'exploration', log_action: 'walked_to', details: { destination: 'Baldur’s Gate' } })
    expect(eventLook(event).label).toBe('Walked to')
    expect(describeEvent(event)).toEqual({ highlight: 'Baldur’s Gate', suffix: '', parts: [], roll: null })
  })

  it('gives the roll its own line: purpose, total and pass/fail', () => {
    const event = saved({ log_action: 'skill_check', details: { roll: { die: 'd20', result: 15, modifier: 2, purpose: 'Insight', success: true } } })
    expect(describeEvent(event)).toEqual({
      highlight: '',
      suffix: '',
      parts: [],
      roll: { purpose: 'Insight', die: 'd20', result: 15, modifier: 2, total: 17, success: true, natural: null },
    })
  })

  it('reads attacks and spells as one sentence, and an empty damage is a miss', () => {
    const attack = saved({ log_type: 'combat', log_action: 'attack', log_characters: "Gor'thar", details: { target: 'Goblin', damage: 35 } })
    expect(describeEvent(attack)).toMatchObject({ highlight: 'Goblin', suffix: ' for 35 dmg', parts: [] })
    expect(isMiss(attack)).toBe(false)

    const spell = saved({ log_type: 'combat', log_action: 'cast_spell', details: { spell: { name: 'Fireball', level: 3 }, target: 'Goblin', damage: 20 } })
    expect(describeEvent(spell)).toMatchObject({ highlight: 'Fireball (lvl 3)', suffix: ' at Goblin for 20 dmg', parts: [] })

    const missedSpell = saved({ log_type: 'combat', log_action: 'cast_spell', details: { spell: { name: 'Ray of Frost' }, target: 'Orc' } })
    expect(isMiss(missedSpell)).toBe(true)
    // Status has damage too, but no damage there is not a miss.
    expect(isMiss(saved({ log_action: 'status', details: { status: 'Poisoned' } }))).toBe(false)
  })

  it('spots natural 1s and 20s on a d20 only', () => {
    const roll = (die: 'd20' | 'd6', result: number) => describeRoll(saved({ details: { roll: { die, result } } }))?.natural
    expect(roll('d20', 20)).toBe(20)
    expect(roll('d20', 1)).toBe(1)
    expect(roll('d20', 12)).toBeNull()
    expect(roll('d6', 1)).toBeNull()
  })

  it('preview is shaped like a saved line', () => {
    const preview = previewEvent({ ...emptyForm('travel'), destination: 'Luskan' })
    expect(preview).toMatchObject({ id: 'preview', log_action: 'arrived', details: { destination: 'Luskan' } })
  })
})

describe('rests', () => {
  it('logs a short/long rest for the whole party and labels it', () => {
    expect(restPayload('long_rest')).toEqual({ log_type: 'rest', log_action: 'long_rest', log_characters: 'Party' })
    expect(eventLook({ log_action: 'short_rest' })).toMatchObject({ label: 'Short Rest', color: 'green' })
    // Rest lines have no quick-log form, so they are delete-only.
    expect(kindOfEvent({ log_action: 'long_rest' })).toBeNull()
  })
})

describe('groupErrors', () => {
  it('maps API keys to form fields', () => {
    expect(
      groupErrors({
        'details.destination': ['Too long.'],
        'details.roll.success': ['Must be true or false.'],
        'details.loot.0.name': ['Required.'],
        log_characters: ['Too long.'],
      }),
    ).toEqual({ destination: 'Too long.', outcome: 'Must be true or false.', items: 'Required.', character: 'Too long.' })
  })
})

describe('dice roll range', () => {
  const check = (die: 'd4' | 'd20' | 'd100', rollResult: string) =>
    validateForm({ ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth', die, rollResult }).roll

  it('accepts results the die can roll', () => {
    expect(check('d20', '1')).toBeUndefined()
    expect(check('d20', '20')).toBeUndefined()
    expect(check('d100', '100')).toBeUndefined()
  })

  it('refuses results outside 1 to the number of faces', () => {
    expect(check('d20', '21')).toBe('A d20 rolls 1 to 20.')
    expect(check('d4', '0')).toBe('A d4 rolls 1 to 4.')
    expect(check('d4', '5')).toBe('A d4 rolls 1 to 4.')
  })
})

describe('PURPOSE_OPTIONS', () => {
  it('lists every skill, ability check and save once', () => {
    const labels = PURPOSE_OPTIONS.map((o) => o.label)
    expect(labels).toContain('Perception')
    expect(labels).toContain('Strength check')
    expect(labels).toContain('Dexterity save')
    expect(labels).toContain('Initiative')
    expect(new Set(labels).size).toBe(labels.length)
    expect(labels).toHaveLength(18 + 6 + 6 + 2)
  })
})
