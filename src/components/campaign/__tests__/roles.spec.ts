import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ActionsPanel from '../ActionsPanel.vue'
import PartyPanel from '../PartyPanel.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<() => unknown>(() => new Promise(() => {})) } }))

type Who = { is_admin?: boolean; is_dm?: boolean; is_story_writer?: boolean }
function buttons(component: typeof ActionsPanel | typeof PartyPanel, who: Who): string[] {
  setActivePinia(createPinia())
  useAuthStore().$patch({ user: { id: 1 } } as never)
  useCampaignStore().$patch({
    current: { campaign_id: 'c1', is_admin: !!who.is_admin, is_dm: !!who.is_dm },
    members: [{ id: 1, name: 'Me', role: 'player', is_story_writer: !!who.is_story_writer, character: null }],
  } as never)
  return mount(component, { global: { stubs: { RouterLink: true, PartyCard: true } } }).findAllComponents(GlyphButton).map((b) => b.props('label') ?? '')
}

describe('campaign page buttons', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows Log a Session and Add NPC to story writers and admins only', () => {
    for (const who of [{ is_story_writer: true }, { is_admin: true }]) expect(buttons(ActionsPanel, who)).toEqual(['Log a Session', 'Create Quest', 'Add NPC', 'Add Notes'])
    for (const who of [{}, { is_dm: true }]) expect(buttons(ActionsPanel, who)).toEqual(['Create Quest', 'Add Notes'])
  })

  it('shows Add Guild to admins and story writers only', () => {
    for (const who of [{ is_story_writer: true }, { is_admin: true }]) expect(buttons(PartyPanel, who)).toContain('Add Guild')
    for (const who of [{}, { is_dm: true }]) expect(buttons(PartyPanel, who)).not.toContain('Add Guild')
  })
})
