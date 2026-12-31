import { describe, expect, it } from 'vitest'
import { doubleDice, emptyRoll, rollError, rollFrom, setRoll, splitDice } from '@/lib/rolls'

describe('setRoll', () => {
  it('works out the total from the die, and the die from the total', () => {
    expect(setRoll(setRoll(emptyRoll(), 'result', '12'), 'modifier', '3')).toMatchObject({ total: '15' })
    expect(setRoll(setRoll(emptyRoll(), 'modifier', '3'), 'total', '18')).toMatchObject({ result: '15', total: '18' })
  })

  it('a modifier that comes later moves the box that was not typed', () => {
    const total = setRoll(emptyRoll(), 'total', '18')
    expect(total.result).toBe('') // without a modifier nobody knows the die
    expect(setRoll(total, 'modifier', '5')).toMatchObject({ result: '13', total: '18' })
    expect(setRoll(setRoll(emptyRoll(), 'result', '10'), 'modifier', '-1').total).toBe('9')
  })

  it('emptying a box empties what followed from it', () => {
    expect(setRoll(rollFrom(12, 3), 'result', '')).toMatchObject({ total: '', modifier: '3' })
  })
})

it('explains a total the die can’t reach', () => {
  expect(rollError(rollFrom(null, 5, 27), 20)).toBe('With +5, a d20 gives 6 to 25.')
  expect(rollError(rollFrom(21), 20)).toBe('A d20 rolls 1 to 20.')
  expect(rollError(rollFrom(null, null, 27), 20)).toBeNull()
})

it('a critical hit doubles every die and never the modifier', () => {
  expect(doubleDice('2d6 + 1d8')).toBe('4d6 + 2d8')
  expect(splitDice('2d8 + 4')).toEqual({ dice: '2d8', modifier: 4 })
  expect(splitDice('1d6 − 1')).toEqual({ dice: '1d6', modifier: -1 })
  expect(splitDice('2d8 + 1d6')).toEqual({ dice: '2d8 + 1d6', modifier: null })
})
