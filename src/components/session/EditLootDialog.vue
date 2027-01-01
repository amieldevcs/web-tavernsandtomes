<script setup lang="ts">
import { computed, ref } from 'vue'
import { faPencil } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import WorthInput from './WorthInput.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import NumberInput from '@/components/common/NumberInput.vue'
import ItemInfoDialog from '@/components/inventory/ItemInfoDialog.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import { WHOLE_PARTY } from '@/lib/characters'
import { useSessionAccess } from '@/composables/useSessionAccess'
import { parseApiError } from '@/lib/error'
import { actionOption, buildPayload, formFromEvent, groupErrors, toInt } from '@/lib/quickLog'
import { useGameSessionStore } from '@/stores/gameSession'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { SessionEvent } from '@/types/session'

// Changes one item of a "Looted" log line. The API corrects the inventory along with the line.
// Mounted when it opens, so it always starts from the line as it is now.
const props = defineProps<{ event: SessionEvent; index: number }>()
const emit = defineEmits<{ close: [] }>()

const store = useGameSessionStore()
const inventory = useInventoryStore()
const toast = useToastStore()

const line = formFromEvent(props.event)! // every line with loot was written by the Loot form
const row = line.items[props.index]!
const item = ref(row.item)
const quantity = ref<string | number>(row.quantity)
const amount = ref(row.item?.value_cp ?? null)
const by = ref(line.character) // '' = the party
const saving = ref(false)
// What the compendium says about the item itself (description, picture, damage), for everybody who
// has one. The magic part when there is one, the same as on the Inventory page.
const { canEditItemInfo } = useSessionAccess()
const infoOpen = ref(false)
const infoId = computed(() => item.value?.magic_type_id ?? item.value?.item_id ?? null)
const error = ref('')

// Somebody who left the campaign since stays a choice, or saving would change who it was.
const names = computed(() => {
  const known = inventory.characters.map((c) => c.name)
  return line.character && !known.includes(line.character) ? [...known, line.character] : known
})

// The list behind this dialog shows the new name colour and picture at once.
function infoSaved() {
  inventory.loadCompendium(true)
  inventory.load()
}

async function save() {
  if (saving.value) return
  if (!item.value) {
    error.value = 'Choose an item, or type a new one.'
    return
  }
  if ((toInt(quantity.value) ?? 0) < 1) {
    error.value = 'The quantity is at least 1.'
    return
  }
  saving.value = true
  error.value = ''
  const changed = { item: { ...item.value, value_cp: amount.value }, quantity: String(quantity.value) }
  try {
    await store.editEvent(props.event.id, buildPayload({
      ...line,
      items: line.items.map((r, i) => (i === props.index ? changed : r)),
      character: by.value,
      // Only when it's somebody else: older lines may have gone to a different place.
      to: by.value === line.character ? line.to : (inventory.characters.find((c) => c.name === by.value)?.id ?? null),
    }, { combat: props.event.log_type === 'combat', round: props.event.round }))
    toast.success('Loot updated', changed.item.name)
    emit('close')
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(groupErrors(fields))[0] ?? message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <TavernDialog :open="true" title="Edit loot" size="sm" @update:open="emit('close')">
    <form class="grid gap-4" novalidate @submit.prevent="save">
      <ItemPicker id="edit-loot-item" v-model="item" />
      <div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
        <div>
          <label for="edit-loot-quantity" class="tome-label">Quantity</label>
          <NumberInput id="edit-loot-quantity" v-model="quantity" class="tome-input" />
        </div>
        <WorthInput v-if="item" id="edit-loot-amount" :key="item.name" v-model="amount" :item="item" class="self-end" />
      </div>
      <div>
        <label for="edit-loot-by" class="tome-label">{{ actionOption(line.kind, line.action)?.by ?? 'Looted by' }}</label>
        <select id="edit-loot-by" v-model="by" class="tome-input">
          <option value="">{{ WHOLE_PARTY }}</option>
          <option v-for="n in names" :key="n" :value="n">{{ n }}</option>
        </select>
        <p v-if="line.items.length > 1" class="mt-1 text-xs text-[#cdb994]">This counts for all {{ line.items.length }} items of the same log entry.</p>
      </div>
      <p v-if="error" class="tome-error" role="alert">{{ error }}</p>
      <div class="flex items-center justify-between gap-2">
        <button v-if="canEditItemInfo && infoId" type="button" class="tome-button" aria-haspopup="dialog" @click="infoOpen = true"><FontAwesomeIcon :icon="faPencil" /> Item details</button>
        <span v-else></span>
        <ArcaneButton type="submit" size="sm" icon="quill-ink" :loading="saving" :label="saving ? 'Saving…' : 'Save'" :disabled="saving" />
      </div>
    </form>
    <ItemInfoDialog v-if="canEditItemInfo" v-model:open="infoOpen" :item-id="infoId" @saved="infoSaved" />
  </TavernDialog>
</template>
