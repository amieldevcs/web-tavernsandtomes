<script setup lang="ts">
import { ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import ItemPicker from './ItemPicker.vue'
import MoneyInput from './MoneyInput.vue'
import TagInput from './TagInput.vue'
import { addItem } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { ItemChoice } from '@/types/inventory'

// Adds an item by hand, to the party or straight to a character.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ owner?: number | null }>() // a character's id, null = the party
const emit = defineEmits<{ added: [] }>()

const store = useInventoryStore()
const campaign = useCampaignStore()
const toast = useToastStore()

const blank = () => ({
  item: null as ItemChoice | null, quantity: 1, bonus: 0, value: null as number | null, magical: false, attunement: false,
  owner: props.owner ?? null, tags: [] as string[], note: '',
})
const form = ref(blank())
const error = ref('')
const saving = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  form.value = blank()
  error.value = ''
  if (!store.data) store.load()
})

async function save() {
  const f = form.value
  if (!f.item) {
    error.value = 'Choose an item, and for a magic type what it is on.'
    return
  }
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    const added = await addItem(campaign.current!.campaign_id, {
      ...f.item, quantity: Number(f.quantity) || 1, bonus: f.bonus, value_cp: f.value, character_id: f.owner, tags: f.tags,
      note: f.note.trim() || null,
      // Only a new item asks for these; for the others the compendium knows.
      is_magical: f.item.item_id ? f.item.is_magical : f.magical || f.attunement, requires_attunement: f.item.item_id ? f.item.requires_attunement : f.attunement,
    })
    toast.success('Item added', added.name)
    if (!f.item.item_id) store.loadCompendium(true)
    open.value = false
    emit('added')
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <TavernDialog v-model:open="open" title="Add an item">
    <form class="grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="save">
      <ItemPicker id="add-item" v-model="form.item" class="sm:col-span-2" />

      <div v-if="form.item && !form.item.item_id" class="flex flex-wrap gap-5 text-sm sm:col-span-2">
        <label class="flex items-center gap-2"><input v-model="form.magical" type="checkbox" class="accent-gold" /> Magical</label>
        <label class="flex items-center gap-2"><input v-model="form.attunement" type="checkbox" class="accent-gold" /> Requires attunement</label>
        <span class="text-[#cdb994]">You can describe it later on its card.</span>
      </div>

      <div>
        <label for="add-owner" class="tome-label">Goes to</label>
        <select id="add-owner" v-model="form.owner" class="tome-input">
          <option :value="null">Party inventory</option>
          <option v-for="c in store.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>
      <div>
        <label for="add-quantity" class="tome-label">Quantity</label>
        <input id="add-quantity" v-model="form.quantity" type="number" min="1" class="tome-input" />
      </div>
      <MoneyInput v-model="form.value" label="Worth, each" placeholder="Not set" />
      <div>
        <label for="add-bonus" class="tome-label">Magic bonus</label>
        <select id="add-bonus" v-model="form.bonus" class="tome-input">
          <option :value="0">None</option>
          <option v-for="n in 3" :key="n" :value="n">+{{ n }}</option>
        </select>
      </div>
      <TagInput v-model="form.tags" :suggestions="store.data?.suggested_tags ?? []" class="sm:col-span-2" />
      <div class="sm:col-span-2">
        <label for="add-note" class="tome-label">Note</label>
        <input id="add-note" v-model="form.note" type="text" maxlength="1000" placeholder="Where it came from, who it's for…" class="tome-input" />
      </div>

      <p v-if="error" class="tome-error sm:col-span-2" role="alert">{{ error }}</p>
      <div class="flex justify-end sm:col-span-2">
        <ArcaneButton type="submit" size="sm" icon="health-increase" :label="saving ? 'Adding…' : 'Add Item'" :disabled="saving" />
      </div>
    </form>
  </TavernDialog>
</template>
