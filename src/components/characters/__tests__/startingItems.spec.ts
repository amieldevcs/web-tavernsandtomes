import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, ref } from 'vue'
import api from '@/api/client'
import { createCharacter } from '@/api/characters'
import StartingItemsPicker from '@/components/characters/StartingItemsPicker.vue'
import ItemsPanel from '@/components/characters/sheet/ItemsPanel.vue'
import { provideSheetEditor } from '@/composables/useSheetEditor'
import { startingAnswers, type StartingDraft } from '@/lib/startingEquipment'
import type { CharacterItem, CharacterPayload, CharacterSheet } from '@/types/character'

vi.mock('@/api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

const item = (id: number, name: string, quantity = 1) => ({ id, slug: name, name, quantity })
const option = (key: string, rest = {}) => ({ option: key, allowed: true, gold: 0, items: [], packs: [], picks: [], ...rest })
const choices = [
  { choice: 1, options: [option('a', { items: [item(1, 'Mace')] }), option('b', { allowed: false, items: [item(2, 'Warhammer')] })] },
  { choice: 2, options: [option('a', { items: [item(3, 'Shield')], packs: [{ name: "Priest's Pack", items: [item(4, 'Candle', 10)] }] })] },
]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('StartingItemsPicker', () => {
  it('loads the choices and collects the answers', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: choices } })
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
    expect(startingAnswers(drafts.value)).toEqual([{ choice: 1, option: 'a', picks: [] }, { choice: 2, option: 'a', picks: [] }])
  })

  it('offers a retry when loading fails', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: { data: choices } })
    const picker = mount(StartingItemsPicker, { props: { classId: 1, raceId: null, subclassId: null, modelValue: [] } })
    await flushPromises()
    await picker.get('[role=alert] button').trigger('click')
    await flushPromises()
    expect(picker.findAll('input[type=radio]')).toHaveLength(2)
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
      skill_proficiencies: ['stealth'], subclass_id: null, starting_equipment: [{ choice: 1, option: 'b', picks: [7, 8] }],
    } as unknown as CharacterPayload)
    expect([...(vi.mocked(api.post).mock.calls[0]![1] as FormData).entries()]).toEqual([
      ['skill_proficiencies[]', 'stealth'],
      ['starting_equipment[0][choice]', '1'],
      ['starting_equipment[0][option]', 'b'],
      ['starting_equipment[0][picks][]', '7'],
      ['starting_equipment[0][picks][]', '8'],
    ])
  })
})
