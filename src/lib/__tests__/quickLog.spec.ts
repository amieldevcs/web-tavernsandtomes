import { describe, expect, it } from 'vitest'
import {
  buildPayload,
  emptyForm,
  eventLook,
  fieldsFor,
  formFromEvent,
  goldPayload,
  groupErrors,
  isMiss,
  kindOfEvent,
  previewEvent,
  restPayload,
  validateForm,
  withoutLoot,
  PURPOSE_OPTIONS,
} from '@/lib/quickLog'
import { rollFrom } from '@/lib/rolls'
import { computePartyGold, describeEvent, describeGroup, describeRoll } from '@/lib/sessionLog'
import type { SessionEvent } from '@/types/session'
import type { ItemChoice } from '@/types/inventory'

const choice = (name: string, over: Partial<ItemChoice> = {}): ItemChoice => ({
  name, item_id: null, magic_type_id: null, bonus: 0, value_cp: null, is_magical: false, requires_attunement: false, ...over,
})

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
  it('asks who gets it only when something is given, and for gold only when it is sold', () => {
    expect(fieldsFor('items', 'used')).toEqual(['from', 'stock'])
    expect(fieldsFor('items', 'gave')).toEqual(['from', 'stock', 'to'])
    expect(fieldsFor('items', 'sold')).toEqual(['from', 'stock', 'gold'])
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

  it('spent gold is negative, in gp, and can come from a character', () => {
    const bought = { ...emptyForm('loot'), action: 'purchased', items: [{ item: choice('Rope', { item_id: 7 }), quantity: '2' }], gold: 505, goldCharacter: 3, to: 3 }
    expect(buildPayload(bought).details).toEqual({
      loot: [{ name: 'Rope', quantity: 2, item_id: 7 }], to_character: 3, gold_delta: -5.05, gold_character: 3,
    })
  })

  it('remembers the coin gold was typed in', () => {
    const paid = { ...emptyForm('loot'), action: 'received', gold: 1_000, goldCoin: 'sp' as const }
    const payload = buildPayload(paid)
    expect(payload.details).toEqual({ gold_delta: 10, gold_coin: 'sp' })
    expect(formFromEvent(saved(payload))).toMatchObject({ gold: 1_000, goldCoin: 'sp' })
    expect(describeEvent(saved(payload)).gold).toEqual({ copper: 1_000, coin: 'sp', owner: null })
  })

  it('quick gold: + is received, - is spent, and the line can be edited afterwards', () => {
    expect(goldPayload(10_000, '')).toMatchObject({ log_action: 'received', log_characters: 'Party', details: { gold_delta: 100 } })
    const spent = goldPayload(-10_000, 'Rooms')
    expect(spent).toMatchObject({ log_action: 'spent', note: 'Rooms', details: { gold_delta: -100 } })
    const form = formFromEvent(saved(spent))!
    expect(validateForm(form)).toEqual({})
    expect(buildPayload(form)).toEqual(spent)
    expect(fieldsFor('loot', 'spent')).toEqual(['gold'])
    expect(validateForm({ ...form, gold: null })).toHaveProperty('gold')
  })

  it('a gold line from when gold had its own tab can still be edited, and money has its own icon', () => {
    const old = saved({ log_type: 'loot', log_action: 'gold_received', log_characters: 'Party', details: { gold_delta: 5 } })
    const form = formFromEvent(old)!
    expect(form.kind).toBe('loot')
    expect(buildPayload(form)).toMatchObject({ log_action: 'gold_received', details: { gold_delta: 5 } })
    const looted = { log_action: 'looted', details: { loot: [{ name: 'Gem' }], gold_delta: 5 } }
    expect(eventLook(old).icon).not.toBe(eventLook(looted).icon)
  })

  it('removing loot keeps the rest of the line, and drops the line when nothing is left', () => {
    const line = (details: SessionEvent['details']) => saved({ log_type: 'loot', log_action: 'looted', log_characters: 'Party', details })
    const [rope, gem] = [{ name: 'Rope', quantity: 1 }, { name: 'Gem', quantity: 2 }]
    expect(withoutLoot(line({ loot: [rope, gem] }), 0)?.details).toEqual({ loot: [gem] })
    expect(withoutLoot(line({ loot: [rope], gold_delta: 5 }), 0)?.details).toEqual({ gold_delta: 5 })
    expect(withoutLoot(line({ loot: [rope] }), 0)).toBeNull()
  })

  it('items that go out are kept apart from loot', () => {
    const items = [{ item: choice('Potion of Healing', { item_id: 9 }), quantity: '1' }, { item: null, quantity: '1' }]
    expect(buildPayload({ ...emptyForm('items'), from: 4, items }).details).toEqual({
      items: [{ name: 'Potion of Healing', quantity: 1, item_id: 9 }], from_character: 4,
    })
  })

  it('a value chosen in a hidden field is not sent', () => {
    // "To" and the gold were filled in, then the action changed to Used.
    const form = { ...emptyForm('items'), action: 'used', to: 4, gold: 100, items: [{ item: choice('Gem'), quantity: '1' }] }
    expect(buildPayload(form).details).toEqual({ items: [{ name: 'Gem', quantity: 1 }] })
  })

  it('skill check keeps purpose and pass/fail on the roll', () => {
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth', roll: rollFrom(12, 4), outcome: 'fail' as const }
    expect(buildPayload(form).details).toEqual({
      roll: { die: 'd20', result: 12, modifier: 4, purpose: 'Stealth', success: false },
    })
  })

  it('only a total stays a total, and comes back the same', () => {
    // Saved as the die, a 20 would light up as a natural 20.
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth', roll: rollFrom(null, null, 20), dc: '15', outcome: 'pass' as const }
    const payload = buildPayload(form)
    expect(payload.details).toEqual({ roll: { die: 'd20', total: 20, dc: 15, purpose: 'Stealth', success: true } })
    expect(describeRoll(saved(payload))).toMatchObject({ result: null, total: 20, natural: null })
    expect(buildPayload(formFromEvent(saved(payload))!)).toEqual(payload)
  })

  it('an attack keeps the weapon and how the damage came about', () => {
    const form = {
      ...emptyForm('attack'), character: 'Elowen', weapon: 'Longsword', target: 'Goblin 1', roll: rollFrom(20, 5), outcome: 'crit' as const,
      damageDice: '2d8', damage: rollFrom(11, 3), damageType: 'slashing',
    }
    const payload = buildPayload(form, { combat: true, round: 2 })
    expect(payload.details).toEqual({
      roll: { die: 'd20', result: 20, modifier: 5, success: true }, critical: true, weapon: 'Longsword', target: 'Goblin 1',
      damage: 14, damage_roll: { dice: '2d8', modifier: 3, result: 11, type: 'slashing' },
    })
    expect(describeEvent(saved(payload))).toMatchObject({ suffix: ' for 14 slashing dmg', parts: ['Longsword: 2d8 [11] + 3'] })
    expect(buildPayload(formFromEvent(saved(payload))!, { combat: true, round: 2 })).toEqual(payload)
    // A miss has no damage, also when some was typed first.
    expect(buildPayload({ ...form, outcome: 'fail' }).details).not.toHaveProperty('damage')
  })

  it('a spell without damage is not a miss', () => {
    const bless = {
      ...emptyForm('cast_spell'), character: 'Elowen', spellName: 'Bless', spellLevel: '1', effect: 'buff' as const,
      concentration: true, rounds: '10', target: 'Thistle, Brannoc',
    }
    expect(validateForm(bless)).toEqual({})
    const payload = buildPayload(bless, { combat: true, round: 1 })
    expect(payload.details).toEqual({ spell: { name: 'Bless', level: 1, effect: 'buff', concentration: true, rounds: 10 }, target: 'Thistle, Brannoc' })
    expect(isMiss(saved(payload))).toBe(false)
    expect(describeEvent(saved(payload))).toMatchObject({ suffix: ' on Thistle, Brannoc', parts: ['Concentration', '1 minute'] })
    expect(buildPayload(formFromEvent(saved(payload))!, { combat: true, round: 1 })).toEqual(payload)
  })

  it('healing is not damage, and a save says who made it', () => {
    const cure = buildPayload({ ...emptyForm('cast_spell'), character: 'Elowen', spellName: 'Cure Wounds', effect: 'healing', damage: rollFrom(6, 3) })
    expect(cure.details).toMatchObject({ healing: 9 })
    expect(cure.details).not.toHaveProperty('damage')
    expect(describeEvent(saved(cure)).suffix).toBe(', healing 9 HP')

    const hold = buildPayload({ ...emptyForm('cast_spell'), character: 'Elowen', spellName: 'Hold Person', effect: 'other', versus: 'save', saveAbility: 'wis', saveDc: '14', saved: 'fail' })
    expect(hold.details?.save).toEqual({ ability: 'wis', dc: 14, success: false })
    expect(describeEvent(saved(hold)).parts).toContain('Wisdom save DC 14: failed')
  })

  it('a ritual only outside of combat', () => {
    const form = { ...emptyForm('cast_spell'), character: 'Elowen', spellName: 'Detect Magic', spellLevel: '1', effect: 'other' as const, ritual: true }
    expect(buildPayload(form).details?.spell).toMatchObject({ ritual: true })
    expect(buildPayload(form, { combat: true, round: 1 }).details?.spell).not.toHaveProperty('ritual')
    expect(describeEvent(saved(buildPayload(form))).highlight).toBe('Detect Magic (ritual)')
  })

  it('items can go to an NPC, who needs a name', () => {
    const form = { ...emptyForm('items'), action: 'gave', from: 4, toNpc: '', items: [{ item: choice('Gem'), quantity: '1' }] }
    expect(validateForm(form)).toHaveProperty('to')
    const payload = buildPayload({ ...form, toNpc: 'Volo' })
    expect(payload.details).toMatchObject({ from_character: 4, to_npc: 'Volo' })
    expect(payload.details).not.toHaveProperty('to_character')
  })

  it('a group roll counts who passed; half is enough for a check, not for a save', () => {
    const row = (name: string, total: number, outcome: 'pass' | 'fail') => ({ name, roll: rollFrom(null, null, total), outcome })
    const form = { ...emptyForm('group_roll'), purpose: 'Stealth', dc: '12', group: [row('Elowen', 15, 'pass'), row('Thistle', 8, 'fail')], onFail: 'The guards wake up' }
    const payload = buildPayload(form)
    expect(payload).toMatchObject({
      log_action: 'group_roll', log_characters: 'Party',
      details: { group: { purpose: 'Stealth', dc: 12, on_fail: 'The guards wake up' }, group_rolls: [{ name: 'Elowen', total: 15, success: true }, { name: 'Thistle', total: 8, success: false }] },
    })
    expect(payload.details).not.toHaveProperty('roll')
    expect(describeGroup(saved(payload))).toMatchObject({ passed: 1, count: 2, together: true })
    expect(describeGroup(saved(buildPayload({ ...form, purpose: 'Dexterity save' })))).toMatchObject({ passed: 1, together: null })
    const empty = { name: 'Shade', roll: rollFrom(), outcome: '' as const }
    expect(validateForm({ ...form, group: [empty] })).toHaveProperty('group')
    expect(buildPayload({ ...form, group: [...form.group, empty] })).toEqual(payload) // didn't roll, isn't in it
    expect(buildPayload(formFromEvent(saved(payload))!)).toEqual(payload)
  })

  it('in combat every line is a combat line with the round', () => {
    const form = { ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Athletics' }
    const payload = buildPayload(form, { combat: true, round: 3 })
    expect(payload.log_type).toBe('combat')
    expect(payload.round).toBe(3)
  })

  it('notes are told by the narrator, or by a character', () => {
    const form = { ...emptyForm('story'), note: 'The bridge collapsed.' }
    expect(buildPayload(form)).toMatchObject({ log_action: 'story', log_characters: 'Narrator', note: 'The bridge collapsed.', details: null })
    for (const character of ['', 'Elowen']) {
      const event = previewEvent({ ...form, character }, {})
      expect(event.log_characters).toBe(character || 'Narrator')
      expect(formFromEvent(event)?.character).toBe(character)
    }
  })
})

describe('validateForm', () => {
  it('asks for the required parts of each quick log', () => {
    expect(validateForm(emptyForm('travel'))).toEqual({ destination: 'Where did the party go?' })
    expect(validateForm(emptyForm('story'))).toEqual({ note: 'Write what happened.' })
    expect(Object.keys(validateForm(emptyForm('skill_check')))).toEqual(['character', 'purpose'])
    expect(validateForm({ ...emptyForm('loot'), gold: 1000 })).toEqual({}) // gold alone is fine
    expect(validateForm(emptyForm('items'))).toEqual({ items: 'Choose an item.' })
    expect(validateForm({ ...emptyForm('items'), action: 'gave', items: [{ item: choice('Gem'), quantity: '1' }] })).toHaveProperty('to')
  })
})

describe('formFromEvent', () => {
  it('round-trips loot and items lines', () => {
    const loot = { ...emptyForm('loot'), action: 'crafted', character: 'Brannoc', items: [{ item: choice('Shield', { item_id: 2, bonus: 1, is_magical: true }), quantity: '1' }], gold: 2050, to: 5, note: 'At the forge' }
    const sold = { ...emptyForm('items'), action: 'sold', from: 5, items: [{ item: choice('Ruby', { item_id: 3, value_cp: 5000 }), quantity: '2' }], gold: 9000, goldCharacter: 5 }
    for (const form of [loot, sold]) {
      const payload = buildPayload(form)
      expect(formFromEvent(saved({ ...payload, log_characters: payload.log_characters ?? null, note: payload.note ?? null, details: payload.details ?? null }))).toEqual(form)
    }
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
    expect(describeEvent(event)).toEqual({ highlight: 'Baldur’s Gate', items: [], suffix: '', parts: [], gold: null, roll: null })
  })

  it('says where items and gold went, without repeating the character', () => {
    const items = [{ name: 'Potion', quantity: 2 }]
    const parts = (over: Partial<SessionEvent>) => describeEvent(saved(over)).parts
    expect(parts({ log_action: 'used', log_characters: 'Elowen', details: { items, from_name: 'Elowen', to_name: 'Party' } })).toEqual([])
    expect(parts({ log_action: 'gave', log_characters: 'Party', details: { items, from_name: 'Party', to_name: 'Elowen' } })).toEqual(['to Elowen'])
    expect(parts({ log_action: 'looted', details: { loot: items, to_name: 'Party', gold_delta: 10.5 } })).toEqual(['to the party inventory'])
    expect(parts({ log_action: 'sold', log_characters: 'Elowen', details: { items, from_name: 'Party', gold_delta: 5, gold_name: 'Elowen' } }))
      .toEqual(['from the party inventory'])
  })

  it('keeps gold apart, gained or spent, and lists items one by one', () => {
    const loot = [{ name: 'Gem', quantity: 2 }, { name: 'Rope' }]
    expect(describeEvent(saved({ log_action: 'looted', details: { loot, gold_delta: 10.5 } }))).toMatchObject({
      highlight: '2× Gem, Rope', items: loot, gold: { copper: 1050 },
    })
    expect(describeEvent(saved({ log_action: 'spent', details: { gold_delta: -5, gold_name: 'Elowen' } })).gold).toEqual({ copper: -500, coin: null, owner: 'Elowen' })
  })

  it('counts only the party\'s own gold', () => {
    const line = (gold_delta: number, gold_character?: number) => saved({ details: { gold_delta, gold_character } })
    expect(computePartyGold(100, [line(0.1), line(0.2), line(-50, 4)])).toBe(100.3)
  })

  it('gives the roll its own line: purpose, total and pass/fail', () => {
    const event = saved({ log_action: 'skill_check', details: { roll: { die: 'd20', result: 15, modifier: 2, purpose: 'Insight', success: true } } })
    expect(describeEvent(event)).toEqual({
      highlight: '',
      items: [],
      suffix: '',
      parts: [],
      gold: null,
      roll: { purpose: 'Insight', die: 'd20', result: 15, modifier: 2, total: 17, success: true, dc: null, natural: null },
    })
  })

  it('reads attacks and spells as one sentence, and an old attack without damage is a miss', () => {
    const attack = saved({ log_type: 'combat', log_action: 'attack', log_characters: "Gor'thar", details: { target: 'Goblin', damage: 35 } })
    expect(describeEvent(attack)).toMatchObject({ highlight: 'Goblin', suffix: ' for 35 dmg', parts: [] })
    expect(isMiss(attack)).toBe(false)

    const spell = saved({ log_type: 'combat', log_action: 'cast_spell', details: { spell: { name: 'Fireball', level: 3 }, target: 'Goblin', damage: 20 } })
    expect(describeEvent(spell)).toMatchObject({ highlight: 'Fireball (lvl 3)', suffix: ' at Goblin for 20 dmg', parts: [] })

    expect(isMiss(saved({ log_action: 'attack', details: { target: 'Orc' } }))).toBe(true)
    const ray = (roll?: { success: boolean }) => isMiss(saved({ log_action: 'cast_spell', details: { spell: { name: 'Ray of Frost' }, target: 'Orc', roll } }))
    expect([ray(), ray({ success: true }), ray({ success: false })]).toEqual([false, false, true])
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

  it('preview has the names a saved line gets from the API', () => {
    const form = { ...emptyForm('loot'), items: [{ item: choice('Gem'), quantity: '1' }], to: 4 }
    expect(previewEvent(form, {}, () => 'Elowen').details).toMatchObject({ to_name: 'Elowen', from_name: 'Party' })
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
  const check = (die: 'd4' | 'd20' | 'd100', result: string) =>
    validateForm({ ...emptyForm('skill_check'), character: 'Thistle', purpose: 'Stealth', die, roll: rollFrom(Number(result)) }).roll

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
