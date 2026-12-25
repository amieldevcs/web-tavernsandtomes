import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/api/client'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import LootsPanel from '../LootsPanel.vue'
import { rarityOf } from '@/lib/items'
import { useCampaignStore } from '@/stores/campaign'
import { useGameSessionStore } from '@/stores/gameSession'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<() => unknown>(), delete: vi.fn<() => unknown>() } }))

const sword = { id: 1, name: 'Longsword', kind: 'weapon', category: 'weapon', rarity: null, is_magical: false, requires_attunement: false, is_magic_type: false, name_pattern: null, cost_cp: 1500, is_own: false }

beforeEach(async () => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: String(url).endsWith('/compendium/1')
      ? { data: { ...sword, attunement_by: null, description: 'A fine blade.', image_url: null, weight: 3, bonuses: [], tags: [], source: 'SRD', armor: null, weapon: null, own_tags: [], slots: [], origin: 'shared' }, bases: [] }
      : { data: [sword], damage_types: [] },
  }))
  useCampaignStore().$patch({ current: { campaign_id: 'c1' } } as never)
  await flushPromises()
  useGameSessionStore().$patch({
    session: { session_id: 's1' },
    events: [{ id: 'e1', position: 1, log_type: 'loot', log_action: 'looted', log_characters: null, details: { loot: [{ name: 'Longsword +2', quantity: 1, item_id: 1, bonus: 2 }] } }],
  } as never)
})

// Test Utils uses the stubs of the last mount everywhere, so both components get the same ones.
const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

describe('LootsPanel', () => {
  const panel = async () => {
    const wrapper = mount(LootsPanel, { props: { canWrite: true }, global })
    await flushPromises()
    return wrapper
  }

  it('colours the name by rarity and opens the item card', async () => {
    const wrapper = await panel()
    const row = wrapper.get('button[aria-label="Show Longsword +2"]')
    expect(row.classes()).toContain('item-rare')
    await row.trigger('click')
    await flushPromises()
    const card = wrapper.get('article')
    expect(card.text()).toContain('A fine blade.')
    expect(card.text()).toContain('+2 attack & damage')
    expect(card.classes()).toContain('item-rare')
  })

  it('asks in a dialog before removing loot', async () => {
    vi.mocked(api.delete).mockResolvedValue({})
    const wrapper = await panel()
    const dialog = mount(ConfirmDialog, { global })
    const press = async (label: string) => {
      await wrapper.get('button[aria-label="Remove Longsword +2"]').trigger('click')
      expect(dialog.text()).toContain('Remove Longsword +2 from the loot?')
      await dialog.findAll('button').find((b) => b.text() === label)!.trigger('click')
      await flushPromises()
    }
    await press('Go back')
    expect(api.delete).not.toHaveBeenCalled()
    await press('Remove')
    expect(api.delete).toHaveBeenCalledOnce()
  })
})

describe('rarityOf', () => {
  it('follows the API: magic first, then the +1/+2/+3 rule, armor one step rarer', () => {
    const look = (kind: 'weapon' | 'armor', category: string, rarity: 'rare' | null = null) => ({ kind, category, rarity })
    expect(rarityOf(look('weapon', 'weapon'), null, 1)).toBe('uncommon')
    expect(rarityOf(look('armor', 'shield'), null, 1)).toBe('uncommon')
    expect(rarityOf(look('armor', 'heavy-armor'), null, 1)).toBe('rare')
    expect(rarityOf(look('weapon', 'weapon'), look('weapon', 'weapon', 'rare'), 3)).toBe('rare')
    expect(rarityOf(look('weapon', 'weapon'))).toBeNull()
  })
})
