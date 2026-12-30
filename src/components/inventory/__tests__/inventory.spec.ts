import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/api/client'
import ItemRow from '../ItemRow.vue'
import AddItemDialog from '@/components/inventory/AddItemDialog.vue'
import CharacterGear from '@/components/inventory/CharacterGear.vue'
import CoinPurse from '@/components/inventory/CoinPurse.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import MoneyDialog from '@/components/inventory/MoneyDialog.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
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

const gear = (items: CharacterItem[], isMine = true) => mount(CharacterGear, {
  props: { character: { id: 5, name: 'Gor', coins: { gp: 12, sp: 34 }, image: null }, items, limits, isMine },
  global: { stubs: { RouterLink: true } },
})

describe('CharacterGear', () => {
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
    const swap = async (isMine = true) => {
      vi.mocked(api.put).mockClear()
      const button = gear([sword, dagger, ownedItem({ id: 3, slot: 'utility', is_equipped: true })], isMine).findAll('.utility .on-cell')
      for (const b of button) await b.trigger('click')
      await flushPromises()
      return vi.mocked(api.put).mock.calls
    }
    // One request: the API moves the old sword to the place that came free.
    expect(await swap()).toEqual([['/inventory/2/slot', { slot: 'right_hand' }]])
    expect(await swap(false)).toEqual([])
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

describe('AddItemDialog', () => {
  it('asks what a new item is, and makes it once even when adding it fails', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [catalog(1, 'Rope')], damage_types: [] } })
    let refuse = true
    vi.mocked(api.post).mockImplementation(async (url) => {
      if (String(url).endsWith('/compendium')) return { data: { data: { id: 77 } } }
      if (refuse) throw new Error('offline')
      return { data: { data: { name: 'Stompers' } } }
    })
    const patch = vi.fn<(url: string, body: unknown) => Promise<unknown>>(async () => ({ data: { data: { id: 77 } } }))
    Object.assign(api, { patch })

    const wrapper = mount(AddItemDialog, { props: { open: false, owner: 5 } })
    await wrapper.setProps({ open: true })
    await flushPromises()
    expect(wrapper.find('#add-slot').exists()).toBe(false)
    await wrapper.get('#add-item').trigger('focus')
    await wrapper.get('#add-item').setValue('Stompers')
    await wrapper.get('#add-item').trigger('blur')
    await wrapper.get('#add-slot').setValue('boots')
    const addBonus = wrapper.findAll('button').find((b) => b.text() === 'Add a bonus')!
    await addBonus.trigger('click')
    await addBonus.trigger('click')
    await wrapper.get('[aria-label="Bonus 2: what it changes"]').setValue('dex')
    await wrapper.get('[aria-label="Bonus 2: number"]').setValue('')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('Give every bonus a number')

    await wrapper.get('[aria-label="Bonus 2: number"]').setValue('2')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(vi.mocked(api.post).mock.calls[0]).toEqual(['/campaigns/c1/compendium', expect.objectContaining({
      item_name: 'Stompers', category: 'gear', equip_slot: 'boots',
      bonuses: [{ target: 'ac', type: 'add', value: 1 }, { target: 'dex', type: 'add', value: 2 }],
    })])

    refuse = false
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(patch).toHaveBeenCalledWith('/campaigns/c1/compendium/77', expect.anything())
    expect(vi.mocked(api.post).mock.lastCall).toEqual(['/campaigns/c1/inventory', expect.objectContaining({ item_id: 77, character_id: 5 })])
    expect(wrapper.emitted('added')).toHaveLength(1)
  })
})

describe('who may add items and change the gold', () => {
  const buttons = async (who: { is_admin?: boolean; is_dm?: boolean; is_story_writer?: boolean }) => {
    useAuthStore().$patch({ user: { id: 1 } } as never)
    useCampaignStore().$patch({
      current: { campaign_id: 'c1', is_admin: !!who.is_admin, is_dm: !!who.is_dm },
      members: [{ id: 1, name: 'Me', role: 'player', is_story_writer: !!who.is_story_writer, character: null }],
    } as never)
    const wrapper = gear([], true)
    await flushPromises()
    return ['Add item', 'Spend or receive gold'].filter((label) => wrapper.findAll('button').some((b) => b.text() === label || b.attributes('aria-label') === label))
  }

  it('is the admin and the story writer, not the DM or the player', async () => {
    for (const who of [{ is_admin: true }, { is_story_writer: true }]) expect(await buttons(who)).toEqual(['Add item', 'Spend or receive gold'])
    for (const who of [{}, { is_dm: true }]) expect(await buttons(who)).toEqual([])
  })
})

describe('CoinPurse', () => {
  const units = (props: object) => mount(CoinPurse, { props: { title: 'Party Gold', coins: { gp: 9500, sp: 0 }, ...props } }).findAll('li').map((li) => li.text())

  it('shows every coin for the party, and only the ones there are for a character', () => {
    expect(units({ every: true })).toEqual(['0pp', '9,500gp', '0ep', '0sp', '0cp'])
    expect(units({})).toEqual(['9,500gp'])
  })
})

describe('MoneyDialog', () => {
  it('exchanges coins, only when it comes out even', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [] } })
    vi.mocked(api.post).mockResolvedValue({})
    useInventoryStore().$patch({ data: { characters: [], items: [], party_money_cp: 1000, party_coins: { sp: 100 } } } as never)
    const wrapper = mount(MoneyDialog, { props: { open: false } })
    await wrapper.setProps({ open: true })
    await flushPromises()
    expect(wrapper.get('#money-owner').text()).toContain('100 sp')
    await wrapper.findAll('button').find((b) => b.text() === 'Exchange')!.trigger('click')

    await wrapper.get('#money-count').setValue(95)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('One gp costs 10 sp')
    await wrapper.get('#money-count').setValue(90)
    expect(wrapper.get('output').text()).toBe('9')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(vi.mocked(api.post).mock.calls).toEqual([['/campaigns/c1/ledger/exchange', expect.objectContaining({ character_id: null, from: 'sp', to: 'gp', count: 90 })]])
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

  it('keeps the coin where it matters', async () => {
    const wrapper = mount(MoneyInput, { props: { label: 'Amount', modelValue: 1_000, coin: 'sp' } })
    expect([wrapper.get<HTMLInputElement>('input').element.value, wrapper.get('select').element.value]).toEqual(['100', 'sp'])
    await wrapper.get('select').setValue('gp')
    expect(wrapper.emitted('update:coin')).toEqual([['gp']])
    expect(wrapper.emitted('update:modelValue')).toEqual([[10_000]])
  })
})

describe('prices', () => {
  it('shows a worth we entered, never the price from the rules', () => {
    const text = (own_value_cp: number | null) => mount(ItemRow, { props: { item: ownedItem({ value_cp: 1500, own_value_cp }) } }).text()
    expect(text(null)).not.toContain('gp')
    expect(text(700)).toContain('7 gp')
  })
})
