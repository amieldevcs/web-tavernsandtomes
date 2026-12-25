import { describe, expect, it } from 'vitest'
import { ownedItem } from '@/components/inventory/__tests__/factory'
import { bonusLines, emptyFilters, filterItems, itemClass, itemIcon } from '@/lib/items'
import { biggestCoin, coinsOf, formatChange, formatMoney, toCopper } from '@/lib/money'

describe('money', () => {
  it('uses the rates of the rules', () => {
    // 10 cp = 1 sp, 5 sp = 1 ep, 2 ep = 1 gp, 10 gp = 1 pp
    expect([toCopper(1, 'sp'), toCopper(2, 'ep'), toCopper(1, 'pp'), toCopper(1, 'ad')]).toEqual([10, 100, 1_000, 1_000_000])
    expect(toCopper(0.29, 'gp')).toBe(29) // 0.29 * 100 is 28.999... in a computer
  })

  it('reads well', () => {
    expect(formatMoney(123_450)).toBe('1,234 gp 5 sp')
    expect(formatMoney(0)).toBe('0 gp')
    expect(formatMoney(-7)).toBe('−7 cp')
    expect(formatChange(200)).toBe('+2 gp')
    expect(coinsOf(1_012_345)).toEqual([['ad', 1], ['pp', 12], ['gp', 3], ['sp', 4], ['cp', 5]])
    expect(biggestCoin(250)).toEqual({ amount: 25, coin: 'sp' })
  })
})

describe('items', () => {
  it('colours consumables first, then by rarity', () => {
    expect(itemClass(ownedItem({ rarity: 'rare', tags: ['consumable'] }))).toBe('item-consumable')
    expect(itemClass(ownedItem({ rarity: 'very_rare' }))).toBe('item-very_rare')
    expect(itemClass(ownedItem())).toBe('item-common')
  })

  it('describes bonuses and numbers', () => {
    const item = ownedItem({
      kind: 'armor', category: 'heavy-armor', bonus: 1, armor: { base_ac: 17, max_dex_bonus: 0, strength_required: 13, stealth_disadvantage: true },
      bonuses: [{ target: 'saving_throws', type: 'add', value: 1 }, { target: 'str', type: 'at_least', value: 19 }],
    })
    expect(bonusLines(item)).toEqual(['+1 AC', '+1 saving throws', 'Strength at least 19'])
    expect(itemIcon({ name: 'Battleaxe', category: 'weapon' })).toBe('axe')
  })

  it('filters by owner, words, tag and rarity, and sorts', () => {
    const items = [
      ownedItem({ id: 1, name: 'Ruby', character_id: null, own_value_cp: 5_000, tags: ['quest item'] }),
      ownedItem({ id: 2, name: 'Longsword', character_id: null, kind: 'weapon', rarity: 'rare', value_cp: 9_000, own_value_cp: 100 }),
      ownedItem({ id: 3, name: 'Longsword', character_id: 5, kind: 'weapon' }),
    ]
    const ids = (over: object) => filterItems(items, { ...emptyFilters(), ...over }).map((i) => i.id)
    expect(ids({ owner: 'party' })).toEqual([2, 1]) // by name
    expect(ids({ special: 'nonmagical' })).toHaveLength(3)
    expect(ids({ owner: 'all', search: 'sword rare' })).toEqual([2])
    expect(ids({ owner: 5 })).toEqual([3])
    expect(ids({ tag: 'quest item' })).toEqual([1])
    expect(ids({ rarity: 'common', owner: 'all' })).toEqual([3, 1])
    expect(ids({ sort: 'value', owner: 'party' })).toEqual([1, 2])
  })
})
