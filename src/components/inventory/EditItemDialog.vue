<script setup lang="ts">
import { ref, watch } from 'vue'
import { faPen } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ItemInfoDialog from './ItemInfoDialog.vue'
import MoneyInput from './MoneyInput.vue'
import TagInput from './TagInput.vue'
import { updateItem } from '@/api/inventory'
import { useSessionAccess } from '@/composables/useSessionAccess'
import { parseApiError } from '@/lib/error'
import { itemClass, itemKind } from '@/lib/items'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { OwnedItem } from '@/types/inventory'

// Edits the item somebody HAS: how many, what it's worth, a note. The pen goes on to what the
// item IS (name, damage, picture...), which counts for every copy in the campaign.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ item: OwnedItem }>()
const emit = defineEmits<{ changed: [] }>()

const store = useInventoryStore()
const toast = useToastStore()
const { canEditItemInfo } = useSessionAccess()

const fill = () => ({
  quantity: props.item.quantity, bonus: props.item.bonus, value_cp: props.item.own_value_cp, tags: [...props.item.own_tags], note: props.item.note ?? '',
})
const form = ref(fill())
const infoOpen = ref(false)
const saving = ref(false)
const error = ref('')
watch(open, (isOpen) => {
  if (!isOpen) return
  form.value = fill()
  error.value = ''
  if (!store.data) store.load() // the character sheet has no tag suggestions yet
})

async function save() {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    await updateItem(props.item.id, { ...form.value, quantity: Number(form.value.quantity), note: form.value.note.trim() || null })
    toast.success('Item updated', props.item.name)
    open.value = false
    emit('changed')
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? message
  } finally {
    saving.value = false
  }
}
function infoSaved() {
  open.value = false
  emit('changed')
}
</script>

<template>
  <TavernDialog v-model:open="open" title="Edit item">
    <form class="grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="save">
      <div class="flex items-center justify-between gap-3 sm:col-span-2" :class="itemClass(item)">
        <div>
          <p class="font-tavern text-xl leading-tight text-(--rarity-text)">{{ item.name }}</p>
          <p class="text-sm text-[#cdb994]">{{ itemKind(item) }}</p>
        </div>
        <ArcaneButton
          v-if="canEditItemInfo" label="" size="sm" :icon="faPen" icon-type="fontawesome" arcane-color="cyan" aria-label="Edit the item's information" title="Name, damage, description, picture…"
          @click="infoOpen = true"
        />
      </div>

      <div>
        <label for="edit-quantity" class="tome-label">Quantity</label>
        <input id="edit-quantity" v-model="form.quantity" type="number" min="1" class="tome-input" />
      </div>
      <div>
        <label for="edit-bonus" class="tome-label">Magic bonus</label>
        <select id="edit-bonus" v-model="form.bonus" class="tome-input">
          <option :value="0">None</option>
          <option v-for="n in 3" :key="n" :value="n">+{{ n }}</option>
        </select>
      </div>
      <MoneyInput v-model="form.value_cp" label="Worth, each" placeholder="Not set" class="sm:col-span-2" />
      <TagInput v-model="form.tags" :suggestions="store.data?.suggested_tags ?? []" class="sm:col-span-2" />
      <div class="sm:col-span-2">
        <label for="edit-note" class="tome-label">Note</label>
        <input id="edit-note" v-model="form.note" type="text" maxlength="1000" placeholder="Item description, and what does it do…" class="tome-input" />
      </div>

      <p v-if="error" class="tome-error sm:col-span-2" role="alert">{{ error }}</p>
      <div class="flex justify-end sm:col-span-2">
        <ArcaneButton type="submit" size="sm" icon="quill-ink" :loading="saving" :label="saving ? 'Saving…' : 'Save'" :disabled="saving" />
      </div>
    </form>
    <ItemInfoDialog v-if="canEditItemInfo" v-model:open="infoOpen" :item-id="item.magic_type_id ?? item.item_id" @saved="infoSaved" />
  </TavernDialog>
</template>
