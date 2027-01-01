import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import api from '@/api/client'
import InitiativeDialog from '../InitiativeDialog.vue'
import TargetInput from '../TargetInput.vue'
import { isGem } from '@/lib/items'
import { TARGET_LIFETIME, useCustomTargetsStore } from '@/stores/customTargets'
import { useGameSessionStore } from '@/stores/gameSession'
import type { GameSession } from '@/types/session'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<(...args: unknown[]) => unknown>(), post: vi.fn<(...args: unknown[]) => unknown>(), patch: vi.fn<(...args: unknown[]) => unknown>(), delete: vi.fn<(...args: unknown[]) => unknown>() } }))

const session = (over: Partial<GameSession> = {}) => ({ session_id: 's1', campaign_id: 'c1', real_world_location: 'Home', in_game_location: [{ id: 'l1', name: 'Waterdeep' }], ...over }) as GameSession

beforeEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
  document.body.innerHTML = ''
  setActivePinia(createPinia())
  useGameSessionStore().session = session()
})

describe('saveLocations', () => {
  it('replaces the place in the Forgotten Realms, new one first', async () => {
    const calls: string[] = []
    vi.mocked(api.post).mockImplementation(async (_, body) => { calls.push(`link ${(body as { name: string }).name}`); return { data: { data: {} } } })
    vi.mocked(api.delete).mockImplementation(async (url) => { calls.push(`unlink ${url}`) })
    vi.mocked(api.patch).mockResolvedValue({ data: { data: session({ in_game_location: [] }) } })
    expect(await useGameSessionStore().saveLocations('Home', ' Neverwinter ')).toBe(true)
    expect(calls).toEqual(['link Neverwinter', 'unlink /game-sessions/s1/locations/l1'])
  })

  it('sends nothing when nothing changed, and only the real world one when that did', async () => {
    const store = useGameSessionStore()
    expect(await store.saveLocations('Home ', 'waterdeep')).toBe(false)
    expect(api.patch).not.toHaveBeenCalled()
    vi.mocked(api.patch).mockResolvedValue({ data: { data: session() } })
    await store.saveLocations('', 'Waterdeep')
    expect(api.patch).toHaveBeenCalledWith('/game-sessions/s1', { real_world_location: null })
    expect(api.post).not.toHaveBeenCalled()
  })
})

describe('custom targets', () => {
  it('belong to one session, and last a day', () => {
    vi.useFakeTimers()
    const store = useCustomTargetsStore()
    store.add('Bandit')
    store.add('bandit') // the same one
    expect(store.names).toEqual(['bandit'])
    useGameSessionStore().session = session({ session_id: 's2' })
    expect(store.names).toEqual([])
    useGameSessionStore().session = session()
    store.clear('s2')
    expect(store.names).toHaveLength(1)
    vi.advanceTimersByTime(TARGET_LIFETIME + 1)
    store.add('Door')
    expect(store.names).toEqual(['Door'])
    store.clear('s1')
    expect(store.names).toEqual([])
  })

  it('picks several, remembers typed ones and can delete those', async () => {
    const wrapper = mount(TargetInput, {
      props: { id: 't', people: [{ name: 'Goblin 1', hint: 'Enemy' }], modelValue: '', 'onUpdate:modelValue': (v: string) => wrapper.setProps({ modelValue: v }) },
    })
    const input = wrapper.find('input')
    const type = async (text: string) => { await input.setValue(text); await input.trigger('keydown', { key: 'Enter' }); await nextTick() }
    await type('goblin 1')
    await type('Guard, Door')
    expect(wrapper.props('modelValue')).toBe('Goblin 1, Guard, Door')
    expect(input.element.value).toBe('')
    expect(useCustomTargetsStore().names).toEqual(['Guard', 'Door'])
    await wrapper.find('[aria-label="Not Guard"]').trigger('click')
    expect(wrapper.props('modelValue')).toBe('Goblin 1, Door')
    await wrapper.find('[aria-label="Delete Guard"]').trigger('mousedown')
    expect(useCustomTargetsStore().names).toEqual(['Door'])
  })
})

describe('Roll Initiative', () => {
  it('uses one roll for every enemy', async () => {
    const store = useGameSessionStore()
    vi.mocked(api.post).mockResolvedValue({ data: { data: { id: 'e1', log_type: 'combat', log_action: 'combat_start', details: null } } })
    mount(InitiativeDialog, { props: { open: true }, attachTo: document.body })
    await flushPromises()
    const set = (selector: string, value: string) => {
      const el = document.querySelector<HTMLInputElement>(selector)!
      el.value = value
      el.dispatchEvent(new Event('input'))
    }
    set('[aria-label="Name of the enemy"]', 'Goblin')
    await nextTick()
    set('[aria-label^="How many"]', '3')
    set('#init-enemies', '12')
    await nextTick()
    document.querySelector('form')!.dispatchEvent(new Event('submit'))
    await flushPromises()
    const body = vi.mocked(api.post).mock.calls[0]![1] as { details: { initiative: { name: string; roll: number }[] } }
    expect(body.details.initiative.map((i) => [i.name, i.roll])).toEqual([['Goblin 1', 12], ['Goblin 2', 12], ['Goblin 3', 12]])
    expect(store.events).toHaveLength(1)
  })
})

it('asks for the worth of gems, not of magic pearls or a whetstone', () => {
  expect(['Ruby', 'gemstones', 'Black pearl'].every((name) => isGem({ name }))).toBe(true)
  expect(isGem({ name: 'Pearl of Power', is_magical: true }) || isGem({ name: 'Whetstone' })).toBe(false)
})
