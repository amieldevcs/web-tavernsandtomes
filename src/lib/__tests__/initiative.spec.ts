import { describe, expect, it } from 'vitest'
import { expandEnemies, sortInitiative } from '@/lib/initiative'

describe('sortInitiative', () => {
  it('sorts by roll + modifier, highest first, and adds the total', () => {
    const order = sortInitiative([
      { name: 'Goblin', roll: 10, modifier: 2 },
      { name: "Gor'thar", roll: 15, modifier: 1 },
      { name: 'Lea', roll: 8, modifier: 5 },
    ])
    expect(order.map((r) => [r.name, r.total])).toEqual([
      ["Gor'thar", 16],
      ['Lea', 13],
      ['Goblin', 12],
    ])
  })

  it('treats a missing modifier as 0', () => {
    expect(sortInitiative([{ name: 'Rat', roll: 4 }])[0]?.total).toBe(4)
  })

  it('breaks ties by modifier, then keeps the original order', () => {
    const order = sortInitiative([
      { name: 'A', roll: 12, modifier: 0 },
      { name: 'B', roll: 10, modifier: 2 },
      { name: 'C', roll: 12, modifier: 0 },
    ])
    expect(order.map((r) => r.name)).toEqual(['B', 'A', 'C'])
  })

  it('does not change the input array', () => {
    const input = [{ name: 'A', roll: 1 }, { name: 'B', roll: 20 }]
    sortInitiative(input)
    expect(input.map((r) => r.name)).toEqual(['A', 'B'])
  })
})

describe('expandEnemies', () => {
  const goblin = { name: 'Goblin', roll: 12, modifier: 2, is_enemy: true }
  const names = (count: number, taken: string[] = []) => expandEnemies(goblin, count, taken).map((e) => e.name)

  it('numbers identical monsters', () => {
    expect(names(3)).toEqual(['Goblin 1', 'Goblin 2', 'Goblin 3'])
    expect(names(1)).toEqual(['Goblin'])
  })

  it('goes on counting when some are there already', () => {
    expect(names(2, ['Goblin 1', 'goblin 2'])).toEqual(['Goblin 3', 'Goblin 4'])
    expect(names(1, ['Goblin'])).toEqual(['Goblin 1'])
  })
})
