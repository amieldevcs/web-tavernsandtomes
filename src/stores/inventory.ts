import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { fetchCompendium, fetchInventory } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import type { CatalogItem, Inventory } from '@/types/inventory'

// Everything the party and its characters own in the CURRENT campaign, and the compendium to
// choose items from. The inventory pages, the item pickers and the session page share it.
export const useInventoryStore = defineStore('inventory', () => {
  const campaign = useCampaignStore()

  const data = ref<Inventory | null>(null)
  const loading = ref(false)
  const error = ref('')

  const compendium = ref<CatalogItem[]>([])
  const damageTypes = ref<string[]>([])
  let compendiumFor: string | null = null

  // Numbers each request, so a slow answer for the previous campaign can't replace a newer one.
  let request = 0

  const items = computed(() => data.value?.items ?? [])
  const characters = computed(() => data.value?.characters ?? [])

  // Keeps showing the old list while the new one is on its way, so the page doesn't jump.
  async function load(): Promise<void> {
    const id = campaign.current?.campaign_id
    if (!id) return
    const current = ++request
    loading.value = true
    error.value = ''
    try {
      const fresh = await fetchInventory(id)
      if (current === request) data.value = fresh
    } catch (e) {
      if (current === request) error.value = parseApiError(e).message
    } finally {
      if (current === request) loading.value = false
    }
  }

  // Cached per campaign: about 500 rows that rarely change.
  async function loadCompendium(force = false): Promise<void> {
    const id = campaign.current?.campaign_id
    if (!id || (!force && compendiumFor === id)) return
    compendiumFor = id
    try {
      const fresh = await fetchCompendium(id)
      if (compendiumFor !== id) return
      compendium.value = fresh.items
      damageTypes.value = fresh.damageTypes
    } catch {
      compendiumFor = null // the next picker that opens tries again
    }
  }

  // Another campaign (or logged out): none of this is theirs.
  watch(() => campaign.current?.campaign_id, () => {
    request++
    data.value = null
    loading.value = false
    error.value = ''
    compendium.value = []
    compendiumFor = null
  })

  return { data, items, characters, loading, error, compendium, damageTypes, load, loadCompendium }
})
