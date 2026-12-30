<script setup lang="ts">
import { ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import BonusEditor from './BonusEditor.vue'
import EquipmentFields from './EquipmentFields.vue'
import MoneyInput from './MoneyInput.vue'
import TagInput from './TagInput.vue'
import { fetchCompendiumItem, removeCompendiumItem, saveCompendiumItem, uploadItemImage } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { blankEquipment, equipmentError, equipmentFrom, equipmentPayload } from '@/lib/itemForm'
import { RARITY_LABELS } from '@/lib/items'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import { RARITIES, type CompendiumItem, type CompendiumPayload, type Rarity } from '@/types/inventory'

// What an item IS: name, rarity, picture, damage... Changes it for this campaign only.
// itemId null = make a homebrew item.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ itemId: number | null }>()
const emit = defineEmits<{ saved: [] }>()

const store = useInventoryStore()
const campaign = useCampaignStore()
const toast = useToastStore()

const item = ref<CompendiumItem | null>(null)
const image = ref<File | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')

const blank = () => ({
  name: '', rarity: 'unique' as Rarity | null, magical: true, attunement: false, attunementBy: '', description: '',
  cost: null as number | null, weight: '' as number | '', tags: [] as string[], equipment: blankEquipment(),
})
const form = ref(blank())

watch(open, async (isOpen) => {
  if (!isOpen) return
  form.value = blank()
  item.value = null
  image.value = null
  error.value = ''
  store.loadCompendium()
  if (props.itemId === null) return

  loading.value = true
  try {
    const i = (await fetchCompendiumItem(campaign.current!.campaign_id, props.itemId)).item
    item.value = i
    form.value = {
      name: i.name, rarity: i.rarity, magical: i.is_magical, attunement: i.requires_attunement, attunementBy: i.attunement_by ?? '',
      description: i.description ?? '', cost: i.cost_cp, weight: i.weight ?? '', tags: i.own_tags, equipment: equipmentFrom(i),
    }
  } catch (e) {
    error.value = parseApiError(e).message
  } finally {
    loading.value = false
  }
})

function payload(): CompendiumPayload {
  const f = form.value
  return {
    item_name: f.name.trim(), rarity: f.rarity, is_magical: f.magical || f.attunement, requires_attunement: f.attunement,
    attunement_by: f.attunement ? f.attunementBy.trim() || null : null, description: f.description.trim() || null, cost_cp: f.cost,
    weight: f.weight === '' ? null : f.weight, tags: f.tags, ...equipmentPayload(f.equipment, !item.value?.is_magic_type),
  }
}

async function run(action: () => Promise<unknown>, message: string) {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    await action()
    toast.success(message, form.value.name)
    store.loadCompendium(true)
    open.value = false
    emit('saved')
  } catch (e) {
    const { message: text, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? text
  } finally {
    saving.value = false
  }
}

// Same limit as the API (CompendiumController). Vercel refuses bigger requests without a clear message.
const MAX_BYTES = 4 * 1024 * 1024

function save() {
  error.value = !form.value.name.trim() ? 'Give the item a name.'
    : (image.value?.size ?? 0) > MAX_BYTES ? 'That image is over 4 MB.' : equipmentError(form.value.equipment)
  if (error.value) return
  const id = campaign.current!.campaign_id
  run(async () => {
    // Remembered, so trying again after a refused picture doesn't make the item twice.
    item.value = await saveCompendiumItem(id, item.value?.id ?? null, payload())
    if (image.value) item.value = await uploadItemImage(id, item.value.id, image.value)
  }, 'Item saved')
}

const confirm = useConfirmStore()
async function remove() {
  const current = item.value!
  const edited = current.origin === 'edited'
  if (!(await confirm.ask(edited
    ? { title: 'Restore original', confirmLabel: 'Restore', message: 'Go back to the version from the rules? Your changes are lost.' }
    : { title: 'Delete item', confirmLabel: 'Delete', message: `Delete ${current.name} from the compendium?` }))) return
  run(() => removeCompendiumItem(campaign.current!.campaign_id, current.id), edited ? 'Original restored' : 'Item deleted')
}
</script>

<template>
  <TavernDialog v-model:open="open" :title="itemId === null ? 'New homebrew item' : 'Edit item'" size="lg">
    <p v-if="loading" class="py-10 text-center" role="status">Leafing through the tome…</p>
    <p v-else-if="itemId !== null && !item" class="tome-error py-10 text-center" role="alert">{{ error }}</p>

    <form v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" novalidate @submit.prevent="save">
      <p class="text-sm text-[#cdb994] sm:col-span-2 lg:col-span-4">
        {{ item?.is_magic_type ? 'This is the magic on the item. Its damage or Armor Class comes from the item underneath.' : '' }}
        Changes count for this campaign only, and for every copy of the item in it.
      </p>

      <div class="sm:col-span-2">
        <label for="info-name" class="tome-label">Name</label>
        <input id="info-name" v-model="form.name" type="text" maxlength="150" class="tome-input" />
      </div>
      <div>
        <label for="info-rarity" class="tome-label">Rarity</label>
        <select id="info-rarity" v-model="form.rarity" class="tome-input">
          <option :value="null">None (ordinary)</option>
          <option v-for="r in RARITIES" :key="r" :value="r">{{ RARITY_LABELS[r] }}</option>
        </select>
      </div>
      <EquipmentFields id="info" v-model="form.equipment" :is-magic-type="!!item?.is_magic_type" />

      <MoneyInput v-model="form.cost" label="Price" />
      <div>
        <label for="info-weight" class="tome-label">Weight (lb)</label>
        <input id="info-weight" v-model="form.weight" type="number" min="0" step="any" class="tome-input" />
      </div>
      <div class="flex flex-wrap items-end gap-x-5 gap-y-2 pb-2 text-sm sm:col-span-2">
        <label class="flex items-center gap-2"><input v-model="form.magical" type="checkbox" class="accent-gold" /> Magical</label>
        <label class="flex items-center gap-2"><input v-model="form.attunement" type="checkbox" class="accent-gold" /> Requires attunement</label>
        <input v-if="form.attunement" v-model="form.attunementBy" type="text" maxlength="255" aria-label="Attunement by" placeholder="By anyone, or: a paladin" class="tome-input min-w-40 flex-1" />
      </div>

      <div class="sm:col-span-2 lg:col-span-4">
        <label for="info-description" class="tome-label">Description</label>
        <textarea id="info-description" v-model="form.description" rows="6" maxlength="20000" placeholder="Item description, and what does it do…" class="tome-input"></textarea>
      </div>
      <BonusEditor v-model="form.equipment.bonuses" class="sm:col-span-2 lg:col-span-4" />
      <TagInput v-model="form.tags" :suggestions="store.data?.suggested_tags ?? []" class="sm:col-span-2" />
      <div class="sm:col-span-2">
        <label for="info-image" class="tome-label">Picture</label>
        <input
          id="info-image" type="file" accept="image/png,image/jpeg,image/webp" class="tome-input"
          @change="image = ($event.target as HTMLInputElement).files?.[0] ?? null"
        />
        <p class="mt-1 text-xs text-[#cdb994]">JPG, PNG or WebP, up to 4 MB. Without one it shows an icon.</p>
      </div>

      <p v-if="error" class="tome-error sm:col-span-2 lg:col-span-4" role="alert">{{ error }}</p>
      <div class="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
        <ArcaneButton
          v-if="item && item.origin !== 'shared'" size="sm" intent="danger" :icon="item.origin === 'edited' ? 'recycle' : 'cancel'" :disabled="saving"
          :label="item.origin === 'edited' ? 'Back to the original' : 'Delete from compendium'" @click="remove"
        />
        <ArcaneButton type="submit" size="sm" icon="quill-ink" :loading="saving" :label="saving ? 'Saving…' : 'Save Item'" :disabled="saving" class="ms-auto" />
      </div>
    </form>
  </TavernDialog>
</template>
