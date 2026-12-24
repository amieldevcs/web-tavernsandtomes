import { describe, expect, it } from 'vitest'
import { catalogReady, itemLabel, startingAnswers, startingDrafts, startingProgress } from '@/lib/startingEquipment'
import type { StartingChoice, StartingOption } from '@/types/rules'

const option = (key: string, rest: Partial<StartingOption> = {}): StartingOption =>
  ({ option: key, allowed: true, gold: 0, items: [], packs: [], picks: [], ...rest })
const weapon = { label: 'Any martial weapon', options: [{ id: 7, name: 'Longsword' }, { id: 8, name: 'Maul' }] }

const choices: StartingChoice[] = [
  { choice: 1, options: [option('a'), option('b', { picks: [weapon, weapon] }), option('c', { allowed: false })] },
  { choice: 2, options: [option('a')] },
]

describe('starting equipment', () => {
  it('starts with only the fixed items filled in', () => {
    const drafts = startingDrafts(choices)
    expect(drafts.map((d) => d.option)).toEqual([null, 'a'])
    expect(startingProgress(drafts)).toBe('empty')
    expect(startingAnswers(drafts)).toEqual([])
  })

  it('is only complete when every pick is made', () => {
    const drafts = startingDrafts(choices)
    drafts[0] = { ...drafts[0]!, option: 'b', picks: [7, null] }
    expect(startingProgress(drafts)).toBe('partial')
    expect(startingAnswers(drafts)).toEqual([])
    drafts[0].picks[1] = 7
    expect(startingAnswers(drafts)).toEqual([
      { choice: 1, option: 'b', picks: [7, 7], packs: [] },
      { choice: 2, option: 'a', picks: [], packs: [] },
    ])
  })

  it('keeps earlier answers that still fit', () => {
    const old = (o: string, picks: (number | null)[]) => [{ choice: 1, open: true, option: o, picks, packs: {} }]
    expect(startingDrafts(choices, old('b', [7, 99]))[0]).toMatchObject({ option: 'b', picks: [7, null] })
    expect(startingDrafts(choices, old('c', []))[0]!.option).toBeNull() // not allowed anymore
  })

  it('sends only changed packs, and keeps them with their option', () => {
    const rope = [{ id: 3, name: 'Rope', quantity: 2 }]
    const drafts = startingDrafts(choices)
    drafts[1] = { ...drafts[1]!, packs: { 'explorers-pack': rope } }
    expect(startingProgress(drafts)).toBe('partial') // not lost silently
    drafts[0] = { ...drafts[0]!, option: 'a' }
    expect(startingAnswers(drafts)[1]!.packs).toEqual([{ slug: 'explorers-pack', items: [{ id: 3, quantity: 2 }] }])
    expect(startingDrafts(choices, drafts)[1]!.packs).toEqual({ 'explorers-pack': rope })
  })

  it('notices an empty catalog', () => {
    expect(catalogReady(choices)).toBe(true)
    const missing = option('a', { items: [{ id: null, slug: 'mace', name: 'Mace', quantity: 1 }] })
    expect(catalogReady([{ choice: 1, options: [missing] }])).toBe(false)
  })

  it('writes quantities', () => {
    expect(itemLabel({ name: 'Arrow', quantity: 20 })).toBe('20 × Arrow')
    expect(itemLabel({ name: 'Mace', quantity: 1 })).toBe('Mace')
  })
})
