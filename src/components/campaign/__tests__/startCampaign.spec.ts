import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/api/client'
import StartCampaignPanel from '../StartCampaignPanel.vue'
import { useCampaignStore } from '@/stores/campaign'
import type { Campaign, CampaignMember } from '@/types/campaign'

vi.mock('@/api/client', () => ({ default: { get: vi.fn<(...args: unknown[]) => unknown>(), post: vi.fn<(...args: unknown[]) => unknown>() } }))

const campaign = { campaign_id: 'c1' } as Campaign
const member = (id: number, name: string, writer = false) => ({ id, name, role: 'player', is_story_writer: writer }) as CampaignMember

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
  useCampaignStore().current = campaign
})

it('starts with the DM and every chosen story writer', async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { data: [member(1, 'Ana', true), member(2, 'Ben'), member(3, 'Cleo')] } })
  vi.mocked(api.post).mockResolvedValue({ data: { data: campaign } })
  const panel = mount(StartCampaignPanel, { props: { campaign } })
  await flushPromises()

  const writers = panel.findAll<HTMLInputElement>('fieldset input')
  expect(writers.map((w) => w.element.checked)).toEqual([true, false, false]) // Ana already is one

  await panel.get('select').setValue(2)
  await writers[1]!.setValue(true) // the DM can be one too
  await writers[2]!.setValue(true)
  await panel.findAll('input').pop()!.setValue(true)
  await panel.findAll('button').pop()!.trigger('click')
  await flushPromises()

  expect(api.post).toHaveBeenCalledWith('/campaigns/c1/start', { assigned_dungeon_master: 2, story_writers: [1, 2, 3] })
  expect(panel.emitted('started')).toHaveLength(1)
})
