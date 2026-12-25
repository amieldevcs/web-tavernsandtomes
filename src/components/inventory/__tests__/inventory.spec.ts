import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/api/client'
import ItemRow from '../ItemRow.vue'
import CharacterGear from '@/components/inventory/CharacterGear.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { useCampaignStore } from '@/stores/campaign'
import type { CharacterItem } from '@/types/character'
import type { CatalogItem, ItemChoice } from '@/types/inventory'
import { limits, ownedItem } from './factory'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<() => unknown>(), post: vi.fn<() => unknown>(), put: vi.fn<() => unknown>() } }))

const catalog = (id: number, name: string, over: Partial<CatalogItem> = {}): CatalogItem => ({
  id, name, kind: 'weapon', category: 'weapon', rarity: null, is_magical: false, requires_attunement: false, is_magic_type: false,
  name_pattern: null, cost_cp: null, is_own: false, ...over,
})

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  useCampaignStore().$patch({ current: { campaign_id: 'c1' } } as never)
})

describe('CharacterGear', () => {
  const gear = (items: CharacterItem[], isMine = true) => mount(CharacterGear, {
    props: { character: { id: 5, name: 'Gor', money_cp: 1234, image: null }, items, limits, isMine },
    global: { stubs: { RouterLink: true } },
  })

  it('has every slot, and a two-handed weapon fills both hands', () => {
    const maul = ownedItem({
      name: 'Maul', kind: 'weapon', slot: 'right_hand', is_equipped: true, weapon: { damage_dice: '2d6', two_handed_damage_dice: null, damage_type: 'Bludgeoning', properties: ['Two-Handed'] },
    })
    const labels = gear([maul]).findAll('.cell').map((c) => c.attributes('aria-label'))
    expect(labels).toHaveLength(18)
    expect(labels.filter((l) => l === 'Ring: empty')).toHaveLength(3)
    expect(labels).toContain('Right Hand: Maul')
    expect(labels).toContain('Left Hand: Maul (two-handed)')
  })

  it('counts each potion on the belt and in the pouch', () => {
    const potion = { name: 'Potion of Healing', category: 'potion', tags: ['consumable'] }
    const wrapper = gear([
      ownedItem({ ...potion, id: 1, quantity: 2, slot: 'potion', is_equipped: true }), ownedItem({ ...potion, id: 2, quantity: 4 }),
    ])
    expect(wrapper.findAll('.potions .cell').map((c) => c.attributes('aria-label'))).toEqual(['Potion: Potion of Healing', 'Potion: Potion of Healing', 'Potion: empty'])
    expect(wrapper.text()).toContain('4 of 5 potions')
  })

  it('swaps a weapon from Utility/Offhand with the one in the right hand', async () => {
    vi.mocked(api.put).mockResolvedValue({})
    const weapon = { kind: 'weapon', slots: ['right_hand', 'left_hand', 'utility'] } as const
    const sword = ownedItem({ ...weapon, slots: [...weapon.slots], id: 1, item_id: 10, name: 'Longsword', slot: 'right_hand', is_equipped: true })
    const dagger = ownedItem({ ...weapon, slots: [...weapon.slots], id: 2, item_id: 11, name: 'Dagger', slot: 'utility', is_equipped: true })
    const swap = async (bag: CharacterItem[], isMine = true) => {
      vi.mocked(api.put).mockClear()
      const button = gear([sword, dagger, ownedItem({ id: 3, slot: 'utility', is_equipped: true }), ...bag], isMine).findAll('.utility .swap')
      for (const b of button) await b.trigger('click')
      await flushPromises()
      return vi.mocked(api.put).mock.calls
    }
    expect(await swap([])).toEqual([['/inventory/2/slot', { slot: 'right_hand' }], ['/inventory/1/slot', { slot: 'utility' }]])
    // The old sword joins its stack in the bag, so one of that stack is taken.
    expect((await swap([{ ...sword, id: 9, slot: null, is_equipped: false }]))[1]![0]).toBe('/inventory/9/slot')
    expect(await swap([], false)).toEqual([])
  })

  it('filters the bag, not what is worn', async () => {
    const wrapper = gear([ownedItem({ id: 1, name: 'Rope' }), ownedItem({ id: 2, name: 'Torch', rarity: 'rare' }), ownedItem({ id: 3, name: 'Lamp', slot: 'utility', is_equipped: true })])
    const rows = () => wrapper.findAll('.bag-list .row').map((r) => r.text())
    expect(rows()).toHaveLength(2)
    await wrapper.get('[aria-label="Search the inventory"]').setValue('rop')
    expect(rows()).toEqual([expect.stringContaining('Rope')])
    await wrapper.get('[aria-label="Rarity"]').setValue('rare')
    expect(wrapper.get('.bag-list').text()).toBe('Nothing matches.')
    expect(wrapper.find('[aria-label="Utility/Offhand: Lamp"]').exists()).toBe(true)
  })

  it('warns in red from the fourth attuned item', () => {
    const attuned = (n: number) => Array.from({ length: n }, (_, i) => ownedItem({ id: i, is_attuned: true }))
    expect(gear(attuned(3)).find('.counter.over').exists()).toBe(false)
    expect(gear(attuned(4)).get('.counter.over').text()).toContain('4/3')
  })

  it('fills an empty slot with something from the bag that fits', async () => {
    vi.mocked(api.put).mockResolvedValue({})
    const wrapper = gear([ownedItem({ id: 7, name: 'Ring of Warmth', kind: 'accessory', category: 'ring', slots: ['ring'] }), ownedItem({ id: 8 })])
    await wrapper.get('button[aria-label="Ring: empty"]').trigger('click')
    const choices = wrapper.findAll('dialog .row .open')
    expect(choices.map((c) => c.text())).toEqual([expect.stringContaining('Ring of Warmth')])
    await choices[0]!.trigger('click')
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/inventory/7/slot', { slot: 'ring' })
    expect(wrapper.emitted('changed')).toHaveLength(1)
  })
})

describe('ItemPicker', () => {
  async function picker() {
    vi.mocked(api.get).mockImplementation(async (url) => String(url).endsWith('/3')
      ? { data: { data: {}, bases: [{ id: 1, name: 'Longsword' }, { id: 2, name: 'Greatsword' }] } }
      : { data: { data: [catalog(1, 'Longsword'), catalog(2, 'Greatsword'), catalog(3, 'Flame Tongue', { is_magic_type: true, name_pattern: 'Flame Tongue {item}', requires_attunement: true })], damage_types: [] } })
    const wrapper = mount(ItemPicker, { props: { id: 'p', modelValue: null as ItemChoice | null, 'onUpdate:modelValue': (v: ItemChoice | null) => { wrapper.setProps({ modelValue: v }) } } })
    await flushPromises()
    const choose = async (id: string, text: string) => {
      await wrapper.get(id).trigger('focus')
      await wrapper.get(id).setValue(text)
      await wrapper.get(id).trigger('keydown', { key: 'Enter' })
      await flushPromises()
    }
    return { wrapper, choose }
  }

  it('chooses an item, and asks what a magic type is on', async () => {
    const { wrapper, choose } = await picker()
    await choose('#p', 'longs')
    expect(wrapper.props('modelValue')).toMatchObject({ name: 'Longsword', item_id: 1 })
    await choose('#p', 'flame')
    expect(wrapper.props('modelValue')).toBeNull() // not an item yet
    await choose('#p-base', 'great')
    expect(wrapper.props('modelValue')).toMatchObject({ name: 'Flame Tongue Greatsword', item_id: 2, magic_type_id: 3, is_magical: true, requires_attunement: true })
  })

  it('takes a new name, also when somebody just leaves the field', async () => {
    const { wrapper } = await picker()
    await wrapper.get('#p').trigger('focus')
    await wrapper.get('#p').setValue('Strange Idol')
    await wrapper.get('#p').trigger('blur')
    await flushPromises()
    expect(wrapper.props('modelValue')).toMatchObject({ name: 'Strange Idol', item_id: null })
    expect(wrapper.get<HTMLInputElement>('#p').element.value).toBe('Strange Idol')
  })
})

describe('MoneyInput', () => {
  it('gives copper and follows changes from outside', async () => {
    const wrapper = mount(MoneyInput, { props: { label: 'Amount', modelValue: 250, 'onUpdate:modelValue': (v: number | null) => { wrapper.setProps({ modelValue: v }) } } })
    const input = wrapper.get<HTMLInputElement>('input')
    expect([input.element.value, wrapper.get('select').element.value]).toEqual(['25', 'sp'])
    await wrapper.get('select').setValue('pp')
    expect(wrapper.props('modelValue')).toBe(25_000)
    await wrapper.setProps({ modelValue: null })
    expect(input.element.value).toBe('')
  })
})

describe('prices', () => {
  it('shows a worth we entered, never the price from the rules', () => {
    const text = (own_value_cp: number | null) => mount(ItemRow, { props: { item: ownedItem({ value_cp: 1500, own_value_cp }) } }).text()
    expect(text(null)).not.toContain('gp')
    expect(text(700)).toContain('7 gp')
  })
})
