import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import api from '@/api/client'
import type { Campaign } from '@/types/campaign'

export const useCampaignStore = defineStore('campaign', () => {
  // The campaign the user is currently playing in, or null if they have none.
  const current = ref<Campaign | null>(null)

  // Every campaign the user belongs to. Loaded lazily, NOT on startup.
  const campaigns = ref<Campaign[]>([])
  const listLoaded = ref(false)
  const loadingList = ref(false)
  const listError = ref(false)
  const switching = ref(false)

  // The API falls back to the newest campaign, so current === null means "no campaigns".
  const hasCampaign = computed(() => current.value !== null)

  // Runs once per page load (the router guard awaits it, like auth.init()).
  let initPromise: Promise<void> | null = null

  async function fetchCurrent(): Promise<void> {
    try {
      const { data } = await api.get<{ data: Campaign | null }>('/campaigns/current')
      current.value = data.data
    } catch {
      current.value = null
      initPromise = null // the request failed: let the next navigation try again
    }
  }

  function init(): Promise<void> {
    initPromise ??= fetchCurrent()
    return initPromise
  }

  // Fetches the full list. `force` re-fetches even if we already have it.
  async function loadCampaigns(force = false): Promise<void> {
    if (loadingList.value || (listLoaded.value && !force)) return
    loadingList.value = true
    listError.value = false
    try {
      const { data } = await api.get<{ data: Campaign[] }>('/campaigns')
      campaigns.value = data.data
      listLoaded.value = true
    } catch {
      listError.value = true
    } finally {
      loadingList.value = false
    }
  }

  // Switch the current campaign. Throws if the API refuses, so the caller can show a message.
  async function setCurrent(campaignId: string): Promise<void> {
    if (switching.value || current.value?.campaign_id === campaignId) return
    switching.value = true
    try {
      const { data } = await api.put<{ data: Campaign }>('/campaigns/current', {
        campaign_id: campaignId,
      })
      current.value = data.data
      // Keep the list we already have in sync instead of re-downloading it.
      campaigns.value = campaigns.value.map((c) => ({
        ...c,
        is_current: c.campaign_id === campaignId,
      }))
    } finally {
      switching.value = false
    }
  }

  // Call after creating a campaign (or accepting an invite) so everything re-reads from the API.
  async function refresh(): Promise<void> {
    listLoaded.value = false
    initPromise = null
    await init()
  }

  // Call on logout so the next person to log in never sees our campaigns.
  function reset(): void {
    current.value = null
    campaigns.value = []
    listLoaded.value = false
    listError.value = false
    initPromise = null
  }

  return {
    current, campaigns, listLoaded, loadingList, listError, switching, hasCampaign,
    init, loadCampaigns, setCurrent, refresh, reset,
  }
})