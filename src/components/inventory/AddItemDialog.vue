<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import BonusEditor from './BonusEditor.vue'
import EquipmentFields from './EquipmentFields.vue'
import ItemPicker from './ItemPicker.vue'
import MoneyInput from './MoneyInput.vue'
import TagInput from './TagInput.vue'
import { addItem, saveCompendiumItem } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { blankEquipment, equipmentError, equipmentPayload } from '@/lib/itemForm'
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
  owner: props.owner ?? null, tags: [] as string[], note: '', equipment: blankEquipment('gear'),
})
const form = ref(blank())
const error = ref('')
const saving = ref(false)

// A typed name the compendium doesn't know: then the form also asks what kind of item it is.
const isNew = computed(() => !!form.value.item && !form.value.item.item_id)
// The homebrew item made for it. Remembered, so trying again after an error (a full potion pouch)
// doesn't make it twice.
const madeId = ref<number | null>(null)
watch(() => form.value.item?.name, () => (madeId.value = null))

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
  error.value = isNew.value ? equipmentError(f.equipment) : ''
  if (error.value) return
  saving.value = true
  try {
    const id = campaign.current!.campaign_id
    if (isNew.value) {
      madeId.value = (await saveCompendiumItem(id, madeId.value, {
        item_name: f.item.name, is_magical: f.magical || f.attunement, requires_attunement: f.attunement, ...equipmentPayload(f.equipment),
      })).id
      store.loadCompendium(true)
    }
    const added = await addItem(id, {
      ...f.item, item_id: f.item.item_id ?? madeId.value, quantity: Number(f.quantity) || 1, bonus: f.bonus, value_cp: f.value, character_id: f.owner, tags: f.tags,
      note: f.note.trim() || null,
    })
    toast.success('Item added', added.name)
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

      <div v-if="isNew" class="flex flex-wrap gap-5 text-sm sm:col-span-2">
        <label class="flex items-center gap-2"><input v-model="form.magical" type="checkbox" class="accent-gold" /> Magical</label>
        <label class="flex items-center gap-2"><input v-model="form.attunement" type="checkbox" class="accent-gold" /> Requires attunement</label>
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
        <input id="add-note" v-model="form.note" type="text" maxlength="1000" placeholder="Item description, and what does it do…" class="tome-input" />
      </div>
      <!-- New to the compendium, so say what it is: then it can be equipped in the right place. -->
      <template v-if="isNew">
        <EquipmentFields id="add" v-model="form.equipment" />
        <BonusEditor v-model="form.equipment.bonuses" class="sm:col-span-2" />
      </template>

      <p v-if="error" class="tome-error sm:col-span-2" role="alert">{{ error }}</p>
      <div class="flex justify-end sm:col-span-2">
        <ArcaneButton type="submit" size="sm" icon="health-increase" :loading="saving" :label="saving ? 'Adding…' : 'Add Item'" :disabled="saving" />
      </div>
    </form>
  </TavernDialog>
</template>
