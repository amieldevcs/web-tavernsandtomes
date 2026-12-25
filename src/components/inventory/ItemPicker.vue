<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import { fetchCompendiumItem } from '@/api/inventory'
import { CATEGORY_LABELS, RARITY_LABELS } from '@/lib/items'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import type { CatalogItem, ItemChoice } from '@/types/inventory'

// Choose an item from the compendium, or type a new one. A magic type ("Flame Tongue") isn't an
// item by itself, so it asks which weapon or armor it's on; until then the choice stays null.
const model = defineModel<ItemChoice | null>({ required: true })
const props = withDefaults(defineProps<{ id?: string; label?: string; inputClass?: string; invalid?: boolean }>(), {
  label: 'Item', inputClass: 'tome-input pe-6',
})

const store = useInventoryStore()
const campaign = useCampaignStore()
onMounted(() => store.loadCompendium())

const NEW = -2 // the option that stands for typed text
const picked = ref<number | null>(model.value ? (model.value.magic_type_id ?? model.value.item_id ?? NEW) : null)
const typed = ref(model.value?.name ?? '')
const base = ref<number | null>(model.value?.magic_type_id ? model.value.item_id : null)
const bases = ref<{ id: number; name: string }[]>([])

const find = (id: number | null) => store.compendium.find((i) => i.id === id)
const magicType = computed(() => { const item = find(picked.value); return item?.is_magic_type ? item : null })

const options = computed<SearchOption[]>(() => [
  ...(typed.value && (picked.value === NEW || !find(picked.value)) && picked.value !== null
    ? [{ value: picked.value, label: typed.value, hint: picked.value === NEW ? 'New item' : undefined }] : []),
  ...store.compendium.map((i) => ({
    value: i.id,
    label: i.name,
    hint: [i.is_own && 'Ours', i.rarity ? RARITY_LABELS[i.rarity] : CATEGORY_LABELS[i.category]].filter(Boolean).join(' · '),
  })),
])

const choice = (item: CatalogItem, type: CatalogItem | null = null): ItemChoice => ({
  // The API makes the real name; this is the same rule, so a preview reads right.
  name: type ? (type.name_pattern?.replace('{item}', item.name) ?? type.name) : item.name,
  item_id: item.id,
  magic_type_id: type?.id ?? null,
  bonus: 0,
  value_cp: null,
  is_magical: !!type || item.is_magical,
  requires_attunement: item.requires_attunement || !!type?.requires_attunement,
})

function create(text: string) {
  typed.value = text
  picked.value = NEW
  model.value = { name: text, item_id: null, magic_type_id: null, bonus: 0, value_cp: null, is_magical: false, requires_attunement: false }
}

async function pick(id: number | null) {
  if (id === picked.value) return
  picked.value = id
  base.value = null
  bases.value = []
  const item = find(id)
  model.value = item && !item.is_magic_type ? choice(item) : null
  if (item?.is_magic_type) await loadBases(item.id)
  // Dwarven Plate only comes as plate: nothing to ask.
  if (picked.value === id && bases.value.length === 1) base.value = bases.value[0]!.id
}

async function loadBases(typeId: number) {
  const id = campaign.current?.campaign_id
  if (!id) return
  const { bases: found } = await fetchCompendiumItem(id, typeId).catch(() => ({ bases: [] }))
  if (picked.value === typeId) bases.value = found
}
if (model.value?.magic_type_id) loadBases(model.value.magic_type_id)

watch(base, (id) => {
  const item = find(id)
  if (magicType.value) model.value = item ? choice(item, magicType.value) : null
})
// Emptied from outside, after the form was sent. (null while a magic type waits for its base.)
function clear() {
  picked.value = base.value = null
  bases.value = []
  typed.value = ''
  model.value = null
}
defineExpose({ clear })
</script>

<template>
  <div class="grid gap-2">
    <div>
      <label v-if="props.label" :for="id" class="tome-label">{{ props.label }}</label>
      <SearchSelect
        :id="id" :model-value="picked" :options="options" :max-shown="60" creatable :invalid="invalid" :input-class="inputClass"
        :aria-label="props.label || 'Item'" placeholder="Search, or type a new item" @update:model-value="pick" @create="create"
      />
    </div>
    <div v-if="magicType">
      <label :for="`${id}-base`" class="tome-label">{{ magicType.name }} on</label>
      <SearchSelect
        :id="`${id}-base`" v-model="base" :options="bases.map((b) => ({ value: b.id, label: b.name }))" :input-class="inputClass"
        placeholder="Which one?" empty-text="Nothing it fits on"
      />
    </div>
  </div>
</template>
