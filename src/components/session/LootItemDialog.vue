<script setup lang="ts">
import { onMounted, ref } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ItemCard from '@/components/inventory/ItemCard.vue'
import { fetchCompendiumItem } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { lootDetails } from '@/lib/items'
import { useCampaignStore } from '@/stores/campaign'
import type { ItemDetails, OwnedItem } from '@/types/inventory'
import type { LootItem } from '@/types/session'

// The card of something looted. A log line only knows which item it is, so the details are fetched.
const props = defineProps<{ item: LootItem; owner: string }>()
const emit = defineEmits<{ close: [] }>()

const campaign = useCampaignStore()
const card = ref<(ItemDetails & Partial<OwnedItem>) | null>(null)
const error = ref('')

onMounted(async () => {
  const id = campaign.current?.campaign_id
  if (!id || !props.item.item_id) {
    error.value = 'Nothing more is known about this item.'
    return
  }
  try {
    const [base, type] = await Promise.all([props.item.item_id, props.item.magic_type_id]
      .map(async (part) => (part ? (await fetchCompendiumItem(id, part)).item : null)))
    card.value = lootDetails(props.item, base!, type ?? null)
  } catch (e) {
    error.value = parseApiError(e).message
  }
})
</script>

<template>
  <TavernDialog :open="true" title="Loot" size="sm" @update:open="emit('close')">
    <ItemCard v-if="card" :item="card" :owner="owner" />
    <p v-else-if="error" class="tome-error py-10 text-center" role="alert">{{ error }}</p>
    <p v-else class="py-10 text-center" role="status">Leafing through the tome…</p>
  </TavernDialog>
</template>
