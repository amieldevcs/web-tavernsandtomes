import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import api from '@/api/client'
import { fetchMembers } from '@/api/campaign'
import type { Campaign, CampaignMember } from '@/types/campaign'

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

  // Does the logged-in user have a character in the CURRENT campaign? Comes with the campaign
  // itself (my_character_id), so switching campaign updates it without an extra request.
  const hasCharacter = computed(() => current.value?.my_character_id != null)

  // ---- Party members of the CURRENT campaign -------------------------------------------
  // Cached per campaign: membersFor remembers which campaign `members` belongs to, so a
  // second component asking for them doesn't trigger a second request.
  const members = ref<CampaignMember[]>([])
  const membersFor = ref<string | null>(null)
  const loadingMembers = ref(false)
  const membersError = ref(false)
  // Every request gets a number. If the user switches campaign while a request is in
  // flight, the older answer arrives with an old number and is ignored.
  let membersRequest = 0

  // Real count once loaded; before that, fall back to the count the campaign came with.
  const memberCount = computed(() =>
    membersFor.value === current.value?.campaign_id
      ? members.value.length
      : (current.value?.members_count ?? 0),
  )

  async function loadMembers(force = false): Promise<void> {
    const campaignId = current.value?.campaign_id
    if (!campaignId) return
    if (!force && membersFor.value === campaignId) return

    const requestId = ++membersRequest
    loadingMembers.value = true
    membersError.value = false
    try {
      const list = await fetchMembers(campaignId)
      if (requestId !== membersRequest) return // a newer request has taken over
      members.value = list
      membersFor.value = campaignId
    } catch {
      if (requestId === membersRequest) membersError.value = true
    } finally {
      if (requestId === membersRequest) loadingMembers.value = false
    }
  }

  function clearMembers(): void {
    membersRequest++ // invalidates anything still in flight
    members.value = []
    membersFor.value = null
    loadingMembers.value = false
    membersError.value = false
  }

  // Campaign changed (switcher, logout, new campaign): the cached party is someone else's.
  watch(
    () => current.value?.campaign_id,
    (id, oldId) => {
      if (id !== oldId) clearMembers()
    },
  )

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
    clearMembers()
  }

  return {
    current, campaigns, listLoaded, loadingList, listError, switching, hasCampaign, hasCharacter,
    init, loadCampaigns, setCurrent, refresh, reset,
    members, loadingMembers, membersError, memberCount, loadMembers,
  }
})