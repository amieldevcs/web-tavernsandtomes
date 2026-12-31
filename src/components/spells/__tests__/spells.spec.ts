import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/api/client'
import {
  castingTime, damageText, durationText, emptySpellFilters, filterSpells, slotChoices, spellActions, spellTabs, spellsOf, statusOf,
} from '@/lib/spells'
import { useCampaignStore } from '@/stores/campaign'
import type { ClassCasting, Spell } from '@/types/spells'
import SpellsView from '@/views/spells/SpellsView.vue'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<() => unknown>(), put: vi.fn<() => unknown>(), delete: vi.fn<() => unknown>() } }))

const spell = (id: number, name: string, over: Partial<Spell> = {}): Spell => ({
  id, slug: name.toLowerCase(), name, level: 1, school: 'Evocation', casting_time: '1 action', range: '60 feet', components: 'V, S', material: null,
  duration: 'Instantaneous', concentration: false, ritual: false, damage: [], save_ability: null, save_success: null, attack_type: null,
  classes: ['Wizard'], subclasses: [], description: 'Boom.', higher_level: null, source: 'SRD 5.1', ...over,
})
const casting = (over: Partial<ClassCasting> = {}): ClassCasting => ({
  class: { id: 1, slug: 'wizard', name: 'Wizard' }, subclass: null, level: 5, starts_at: 1, mode: 'spellbook', caster_type: 'full', ability: 'int',
  ability_modifier: 3, proficiency_bonus: 3, save_dc: 14, attack_bonus: 6, max_spell_level: 3,
  limits: [{ key: 'spells', label: 'Spells prepared', max: 8, used: 1 }], variants: null, picks: [], gained: [], expanded: [], options: [], ...over,
})
const fireball = spell(3, 'Fireball', {
  level: 3, damage: [{ type: 'fire', dice: { 3: '8d6', 4: '9d6', 5: '10d6' } }], save_ability: 'dex', save_success: 'half', material: 'bat guano',
  subclasses: ['Fiend (Warlock)'],
})
const caster = { characterLevel: 5, modifier: 3, maxSlot: 3 }

describe('damage', () => {
  it('follows the slot, and for a cantrip the character level', () => {
    expect(damageText(fireball, caster)).toBe('8d6 fire')
    expect(damageText(fireball, caster, 5)).toBe('10d6 fire')
    const bolt = spell(1, 'Fire Bolt', { level: 0, damage: [{ type: 'fire', dice: { 1: '1d10', 5: '2d10', 11: '3d10' } }] })
    expect(damageText(bolt, { ...caster, characterLevel: 4 })).toBe('1d10 fire')
    expect(damageText(bolt, { ...caster, characterLevel: 10 })).toBe('2d10 fire')
  })

  it('fills in the spellcasting modifier', () => {
    const heal = spell(1, 'Cure Wounds', { damage: [{ type: 'healing', dice: { 1: '1d8 + MOD' } }] })
    expect(damageText(heal, caster)).toBe('1d8 + 3 healing')
    expect(damageText(heal, { ...caster, modifier: -1 })).toBe('1d8 − 1 healing')
    expect(damageText(heal, { ...caster, modifier: 0 })).toBe('1d8 healing')
  })

  it('offers only slots the character has', () => {
    expect(slotChoices(fireball, { ...caster, maxSlot: 5 })).toEqual([3, 4, 5])
    expect(slotChoices(fireball, { ...caster, maxSlot: 1 })).toEqual([3])
    expect(slotChoices(spell(1, 'Shield'), caster)).toEqual([])
  })
})

describe('texts', () => {
  it('reads the same in both rulesets', () => {
    expect(castingTime({ casting_time: '1 bonus action' })).toBe('Bonus action')
    expect(castingTime({ casting_time: 'Bonus Action, which you take after hitting' }, true)).toBe('Bonus action')
    expect(castingTime({ casting_time: '10 minutes' })).toBe('10 minutes')
    for (const duration of ['up to 1 minute', 'Concentration, up to 1 minute']) {
      expect(durationText({ duration, concentration: true })).toBe('Concentration, up to 1 minute')
    }
  })
})

describe('what a class does with spells', () => {
  const labels = (c: ClassCasting) => spellTabs(c).map((t) => t.label)

  it('has the tabs of its kind of caster', () => {
    expect(labels(casting())).toEqual(['Spellbook', 'Prepared', 'School Spells', 'Learn Spells'])
    expect(labels(casting({ class: { id: 2, slug: 'warlock', name: 'Warlock' }, mode: 'known' }))).toEqual(['Spells Known', 'Patron Spells', 'Learn Spells'])
    expect(labels(casting({ class: { id: 3, slug: 'druid', name: 'Druid' }, mode: 'prepared' }))).toEqual(['Druid Spells', 'Prepared', 'Circle Spells'])
  })

  it('writes in the book first and prepares from it', () => {
    const c = casting({ options: [1, 2, 3], picks: [{ spell_id: 2, is_prepared: false }, { spell_id: 3, is_prepared: true }], gained: [{ spell_id: 4, class_level: 3 }] })
    const actions = (id: number, level = 1) => spellActions(c, { id, level }).map((a) => a.key)
    expect([actions(1), actions(2), actions(3), actions(4), actions(9)]).toEqual([['write'], ['prepare', 'drop'], ['unprepare', 'drop'], [], []])
    expect(actions(1, 0)).toEqual(['learn'])
    expect(statusOf(c, { id: 4, level: 1 })).toBe('always')

    const spells = new Map([1, 2, 3, 4].map((id) => [id, spell(id, `S${id}`)]))
    const ids = (tab: 'known' | 'prepared' | 'gained' | 'learn') => spellsOf(c, tab, spells).map((s) => s.id)
    expect([ids('known'), ids('prepared'), ids('gained'), ids('learn')]).toEqual([[2, 3], [4, 3], [4], [1, 2, 3]])
  })
})

describe('filterSpells', () => {
  it('searches damage and text, and sorts by level', () => {
    const list = [fireball, spell(1, 'Shield', { school: 'Abjuration', casting_time: '1 reaction, when hit' })]
    expect(filterSpells(list, emptySpellFilters()).map((s) => s.name)).toEqual(['Shield', 'Fireball'])
    expect(filterSpells(list, { ...emptySpellFilters(), search: 'fire boom' })).toEqual([fireball])
    expect(filterSpells(list, { ...emptySpellFilters(), time: 'reaction' }).map((s) => s.name)).toEqual(['Shield'])
    expect(filterSpells(list, { ...emptySpellFilters(), special: 'damage', level: 1 })).toEqual([])
  })
})

describe('SpellsView', () => {
  const member = (id: number, name: string) => ({ id, character: { id, character_name: name, profile_picture_url: null } })
  const state = (over: Partial<ClassCasting> = {}) => ({ character_level: 5, classes: [casting(over)], slots: [{ level: 1, total: 4, used: 1 }, { level: 3, total: 2, used: 0 }], pact_slots: null })

  beforeEach(async () => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    const campaign = useCampaignStore()
    campaign.$patch({ current: { campaign_id: 'c1', my_character_id: 7 } } as never)
    await flushPromises() // a new campaign empties the members first
    campaign.$patch({ members: [member(7, 'Gale'), member(8, 'Karlach')] } as never)
    campaign.loadMembers = vi.fn<() => Promise<void>>(async () => {})
  })
  const open = async (props = {}) => {
    const wrapper = mount(SpellsView, { props, global: { stubs: { RouterLink: { template: '<a><slot /></a>' }, PanelTitle: true } } })
    await flushPromises()
    return wrapper
  }

  it('shows the numbers, and a card with everything about a spell', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: state({ picks: [{ spell_id: 3, is_prepared: false }] }), spells: [fireball] } })
    const wrapper = await open()
    expect(api.get).toHaveBeenCalledWith('/characters/7/spells')
    const stats = wrapper.get('[aria-label="Spellcasting"]').text()
    expect(stats).toContain('8 + 3 proficiency + 3 Intelligence')
    expect(stats).toContain('+6')
    expect(stats).toContain('1 / 8')
    expect(wrapper.findAll('.rune')).toHaveLength(6)
    expect(wrapper.findAll('.rune.lit')).toHaveLength(5)

    await wrapper.get('.row .open').trigger('click')
    const card = wrapper.get('article').text()
    for (const text of ['3rd-level Evocation', 'Action', '60 feet', 'Verbal, Somatic', 'bat guano', 'Dexterity, DC 14 (half on success)', '8d6 fire', 'Fiend (Warlock)', 'Boom.']) {
      expect(card).toContain(text)
    }
  })

  it('prepares with the button on the row and shows the new state', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: state({ picks: [{ spell_id: 3, is_prepared: false }] }), spells: [fireball] } })
    vi.mocked(api.put).mockResolvedValue({ data: { data: state({ picks: [{ spell_id: 3, is_prepared: true }] }) } })
    const wrapper = await open()
    expect(wrapper.get('.row').classes()).not.toContain('ready')
    await wrapper.get('[aria-label="Prepare: Fireball"]').trigger('click')
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/characters/7/spells/3', { class_id: 1, is_prepared: true })
    expect(wrapper.find('[aria-label="Unprepare: Fireball"]').exists()).toBe(true)
    expect(wrapper.get('.row').classes()).toContain('ready') // the bright left edge
  })

  it('lets you read the spells of others but not change them', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: state({ picks: [{ spell_id: 3, is_prepared: false }] }), spells: [fireball] } })
    const wrapper = await open()
    await wrapper.findAll('[aria-label="Character"] button')[1]!.trigger('click')
    await flushPromises()
    expect(api.get).toHaveBeenLastCalledWith('/characters/8/spells')
    expect(wrapper.findAll('.row')).toHaveLength(1)
    expect(wrapper.find('.tome-small').exists()).toBe(false)
    expect(wrapper.findAll('.rune:not(:disabled)')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('Restore all')
  })

  it('dulls the rune you click, saves the number, and brings all of them back', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: state(), spells: [] } })
    vi.mocked(api.put).mockImplementation(async (_url: unknown, body: unknown) => {
      const fresh = state()
      fresh.slots[0]!.used = (body as { used: number }).used
      return { data: { data: fresh } }
    })
    const wrapper = await open()
    const lit = () => wrapper.findAll('.rune').map((r) => r.classes().includes('lit'))
    expect(lit()).toEqual([true, true, true, false, true, true]) // one used before

    // Two quick clicks: both show at once and are sent in order.
    await wrapper.findAll('.rune')[0]!.trigger('click')
    expect(lit()).toEqual([false, true, true, false, true, true])
    await wrapper.findAll('.rune')[1]!.trigger('click')
    await flushPromises()
    expect(vi.mocked(api.put).mock.calls).toEqual([2, 3].map((used) => ['/characters/7/spell-slots', { level: 1, pact: false, used }]))
    expect(lit()).toEqual([false, false, true, false, true, true])

    await wrapper.findAll('.rune')[0]!.trigger('click') // a dull one comes back
    await flushPromises()
    expect(lit()).toEqual([true, false, true, false, true, true])

    const full = state()
    full.slots[0]!.used = 0
    vi.mocked(api.delete).mockResolvedValue({ data: { data: full } })
    await wrapper.get('.restore').trigger('click')
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/characters/7/spell-slots')
    expect(lit()).not.toContain(false)
    expect(wrapper.find('.restore').exists()).toBe(false)
  })

  it('puts the slots beside the title of their level, also of a level without spells', async () => {
    const data = { ...state({ picks: [{ spell_id: 3, is_prepared: true }] }), pact_slots: { level: 3, total: 1, used: 0 } }
    vi.mocked(api.get).mockResolvedValue({ data: { data, spells: [fireball] } })
    const wrapper = await open()
    const titles = () => wrapper.findAll('.level').map((l) => [l.get('h3').text(), l.findAll('.rune').length])
    expect(titles()).toEqual([['1st level 0', 4], ['3rd level 1', 3]])

    vi.mocked(api.put).mockResolvedValue({ data: { data } })
    await wrapper.get('[aria-label="Use a level 3 pact slot"]').trigger('click')
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/characters/7/spell-slots', { level: 3, pact: true, used: 1 })

    // While searching only the levels with a match are left.
    await wrapper.get('input[type="search"]').setValue('fire')
    expect(titles()).toEqual([['3rd level 1', 3]])
  })

  it('stacks the level titles, and goes to the first spell of a level on click', async () => {
    const spells = [spell(1, 'Light', { level: 0 }), spell(2, 'Shield'), fireball]
    vi.mocked(api.get).mockResolvedValue({ data: { data: state({ picks: [1, 2, 3].map((spell_id) => ({ spell_id, is_prepared: true })) }), spells } })
    const wrapper = await open()
    // Cantrips stay out of the pile; the others come below each other (header 80, title 40).
    expect(wrapper.findAll('.level').map((l) => l.classes().includes('sticky'))).toEqual([false, true, true])
    expect(wrapper.findAll('.level').slice(1).map((l) => l.attributes('style'))).toEqual(['--title-top: 80px;', '--title-top: 120px;'])

    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.spyOn(wrapper.get('[data-level="3"]').element, 'getBoundingClientRect').mockReturnValue({ top: 1000 } as DOMRect)
    await wrapper.get('[title="Go to 3rd level"]').trigger('click')
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000 - 2 * 40 - 6 - 80, behavior: 'smooth' })
    scrollTo.mockRestore()
  })

  it('shows the saved slots again when a click could not be saved', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: state(), spells: [] } })
    const wrapper = await open()
    vi.mocked(api.get).mockResolvedValue({ data: { data: state(), spells: [] } })
    vi.mocked(api.put).mockRejectedValue(new Error('offline'))
    await wrapper.findAll('.rune')[0]!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.rune.lit')).toHaveLength(5)
  })

  it('says so when a character has no magic, and when loading fails', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: { character_level: 1, classes: [], slots: [], pact_slots: null }, spells: [] } })
    expect((await open()).text()).toContain('Gale has no magic')
    vi.mocked(api.get).mockRejectedValue(new Error('offline'))
    expect((await open()).find('[role="alert"]').exists()).toBe(true)
  })
})
