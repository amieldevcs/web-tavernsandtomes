import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, ref } from 'vue'
import api from '@/api/client'
import { createCharacter } from '@/api/characters'
import SearchSelect from '@/components/common/SearchSelect.vue'
import PackEditor from '@/components/characters/PackEditor.vue'
import StartingItemsPicker from '@/components/characters/StartingItemsPicker.vue'
import ItemsPanel from '@/components/characters/sheet/ItemsPanel.vue'
import { provideSheetEditor } from '@/composables/useSheetEditor'
import { startingAnswers, type PackLine, type StartingDraft } from '@/lib/startingEquipment'
import type { CharacterItem, CharacterPayload, CharacterSheet } from '@/types/character'

vi.mock('@/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

const item = (id: number, name: string, quantity = 1) => ({ id, slug: name, name, quantity })
const option = (key: string, rest = {}) => ({ option: key, allowed: true, gold: 0, items: [], packs: [], picks: [], ...rest })
const choices = [
  { choice: 1, options: [option('a', { items: [item(1, 'Mace')] }), option('b', { allowed: false, items: [item(2, 'Warhammer')] })] },
  { choice: 2, options: [option('a', { items: [item(3, 'Shield')], packs: [{ slug: 'priests-pack', name: "Priest's Pack", items: [item(4, 'Candle', 10)] }] })] },
]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('StartingItemsPicker', () => {
  it('loads the choices and collects the answers', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: choices, pack_items: [{ id: 4, name: 'Candle' }, { id: 5, name: 'Rope' }] } })
    const drafts = ref<StartingDraft[]>([])
    const picker = mount(defineComponent(() => () => h(StartingItemsPicker, {
      classId: 1, raceId: 2, subclassId: null, modelValue: drafts.value, 'onUpdate:modelValue': (d: StartingDraft[]) => { drafts.value = d },
    })))
    await flushPromises()

    const radios = picker.findAll('input[type=radio]')
    expect(radios.map((r) => r.attributes('disabled') !== undefined)).toEqual([false, true]) // needs proficiency
    expect(picker.text()).toContain('10 × Candle')
    expect(startingAnswers(drafts.value)).toEqual([])

    await radios[0]!.setValue()
    expect(startingAnswers(drafts.value)).toEqual([{ choice: 1, option: 'a', picks: [], packs: [] }, { choice: 2, option: 'a', picks: [], packs: [] }])
  })

  it('chooses an option when its pack is edited, and closes the other pack', async () => {
    const pack = (slug: string) => option(slug, { packs: [{ slug, name: slug, items: [item(4, 'Candle')] }] })
    vi.mocked(api.get).mockResolvedValue({ data: { data: [{ choice: 1, options: [pack('a'), pack('b')] }], pack_items: [] } })
    const drafts = ref<StartingDraft[]>([])
    const picker = mount(defineComponent(() => () => h(StartingItemsPicker, {
      classId: 1, raceId: 2, subclassId: null, modelValue: drafts.value, 'onUpdate:modelValue': (d: StartingDraft[]) => { drafts.value = d },
    })))
    await flushPromises()

    const editors = () => picker.findAll('button[aria-expanded]')
    const expanded = () => editors().map((b) => b.attributes('aria-expanded'))
    expect(editors()).toHaveLength(2) // every pack, chosen or not
    await editors()[0]!.trigger('click')
    expect([drafts.value[0]!.option, ...expanded()]).toEqual(['a', 'true', 'false'])
    await picker.get('input[type=number]').setValue('5')
    await editors()[1]!.trigger('click')
    expect([drafts.value[0]!.option, ...expanded()]).toEqual(['b', 'false', 'true'])
    expect(drafts.value[0]!.packs).toEqual({})
  })

  it('offers a retry when loading fails', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: { data: choices, pack_items: [{ id: 4, name: 'Candle' }, { id: 5, name: 'Rope' }] } })
    const picker = mount(StartingItemsPicker, { props: { classId: 1, raceId: null, subclassId: null, modelValue: [] } })
    await flushPromises()
    await picker.get('[role=alert] button').trigger('click')
    await flushPromises()
    expect(picker.findAll('input[type=radio]')).toHaveLength(2)
  })
})

describe('PackEditor', () => {
  const standard = { slug: 'p', name: 'Pack', items: [item(4, 'Candle', 10), item(6, 'Bell')] }
  function editor() {
    const lines = ref<PackLine[] | null>(null)
    const wrapper = mount(defineComponent(() => () => h(PackEditor, {
      id: 'x', active: true, pack: standard, options: [{ id: 4, name: 'Candle' }, { id: 5, name: 'Rope' }, { id: 6, name: 'Bell' }],
      modelValue: lines.value, 'onUpdate:modelValue': (l: PackLine[] | null) => { lines.value = l },
    })))
    return { lines, wrapper }
  }

  it('changes amounts, removes and adds items, and goes back to the standard pack', async () => {
    const { lines, wrapper } = editor()
    await wrapper.get('button[aria-expanded]').trigger('click')
    expect(lines.value).toBeNull() // only looking changes nothing

    await wrapper.get('input[type=number]').setValue('3')
    expect(lines.value).toEqual([{ id: 4, name: 'Candle', quantity: 3 }, { id: 6, name: 'Bell', quantity: 1 }])
    await wrapper.get('button[aria-label="Remove Bell"]').trigger('click')

    const select = wrapper.getComponent(SearchSelect)
    expect(select.props('options').map((o) => o.label)).toEqual(['Rope', 'Bell']) // not what's already in
    select.vm.$emit('update:modelValue', 5)
    await flushPromises()
    expect(lines.value).toEqual([{ id: 4, name: 'Candle', quantity: 3 }, { id: 5, name: 'Rope', quantity: 1 }])

    await wrapper.findAll('button').find((b) => b.text() === 'Back to the standard pack')!.trigger('click')
    expect(lines.value).toBeNull()
  })

  it('keeps amounts between 1 and 999', async () => {
    const { lines, wrapper } = editor()
    await wrapper.get('button[aria-expanded]').trigger('click')
    const input = wrapper.get<HTMLInputElement>('input[type=number]')
    for (const [typed, saved] of [['0', 1], ['', 1], ['5000', 999]] as const) {
      await input.setValue(typed)
      expect(lines.value![0]!.quantity).toBe(saved)
      expect(input.element.value).toBe(String(saved))
    }
  })
})

describe('ItemsPanel', () => {
  const owned = {
    id: 9, name: 'Chain Mail', kind: 'armor', category: 'heavy-armor', description: null, quantity: 1, is_equipped: false, is_proficient: false,
    armor: { base_ac: 16, max_dex_bonus: 0, strength_required: 13, stealth_disadvantage: true }, weapon: null,
  } satisfies CharacterItem
  const panel = (items: CharacterItem[], gold = 0, editable = true) => mount(defineComponent({
    setup() {
      provideSheetEditor(() => {}, ref(editable))
      return () => h(ItemsPanel, { character: { id: 5, character_name: 'Gor', gold, items } as unknown as CharacterSheet })
    },
  }), { global: { stubs: { GlyphButton: { template: '<button class="choose" />' } } } })

  it('warns about proficiency and still lets the player equip', async () => {
    vi.mocked(api.patch).mockResolvedValue({ data: { data: { character_name: 'Gor' } } })
    const wrapper = panel([owned])
    expect(wrapper.text()).toContain('AC 16 · Strength 13 · Stealth disadvantage')
    expect(wrapper.text()).toContain('Not proficient')
    await wrapper.get('button[aria-label="Equip Chain Mail"]').trigger('click')
    expect(api.patch).toHaveBeenCalledWith('/characters/5/items/9', { is_equipped: true })
  })

  it('keeps equipped items out of the inventory', () => {
    const [worn, inventory] = panel([{ ...owned, is_equipped: true }, { ...owned, id: 10, name: 'Maul', kind: 'weapon', armor: null }])
      .findAll('section.sheet-panel').map((s) => s.text())
    expect(worn).toContain('Chain Mail')
    expect(worn).not.toContain('Maul')
    expect(inventory).toContain('Maul')
    expect(inventory).not.toContain('Chain Mail')
  })

  it('offers starting items only to the player of a character with nothing', () => {
    expect(panel([]).find('.choose').exists()).toBe(true)
    expect(panel([], 0, false).find('.choose').exists()).toBe(false)
    expect(panel([], 55).find('.choose').exists()).toBe(false)
    expect(panel([owned], 0, false).find('button').exists()).toBe(false)
  })
})

describe('createCharacter', () => {
  it('writes the starting items as nested form fields', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { data: {} } })
    await createCharacter('c1', {
      skill_proficiencies: ['stealth'], subclass_id: null, starting_equipment: [{ choice: 1, option: 'b', picks: [7, 8], packs: [{ slug: 'priests-pack', items: [{ id: 4, quantity: 3 }] }] }],
    } as unknown as CharacterPayload)
    expect([...(vi.mocked(api.post).mock.calls[0]![1] as FormData).entries()]).toEqual([
      ['skill_proficiencies[]', 'stealth'],
      ['starting_equipment[0][choice]', '1'],
      ['starting_equipment[0][option]', 'b'],
      ['starting_equipment[0][picks][]', '7'],
      ['starting_equipment[0][picks][]', '8'],
      ['starting_equipment[0][packs][0][slug]', 'priests-pack'],
      ['starting_equipment[0][packs][0][items][0][id]', '4'],
      ['starting_equipment[0][packs][0][items][0][quantity]', '3'],
    ])
  })
})
