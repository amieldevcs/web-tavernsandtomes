<script setup lang="ts">
import { computed, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPen } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import CoinPurse from './CoinPurse.vue'
import ItemRow from './ItemRow.vue'
import { RARITY_LABELS, SORT_LIST, emptyFilters, filterItems } from '@/lib/items'
import type { CoinCounts } from '@/lib/money'
import { RARITIES, type OwnedItem } from '@/types/inventory'

// What a character carries besides potions, and their gold. Beside their equipment, or in a
// full-screen dialog on phones (`full`: the dialog scrolls, not the list).
const props = defineProps<{
  items: (OwnedItem & { is_proficient?: boolean | null })[]
  coins: CoinCounts
  name: string
  canManage: boolean
  canAddItems: boolean
  canEditLedger: boolean
  full?: boolean
}>()
defineEmits<{ open: [item: OwnedItem]; remove: [item: OwnedItem]; add: []; money: [] }>()

const filters = ref(emptyFilters())
const isFiltered = computed(() => !!filters.value.search.trim() || !!filters.value.rarity)
const shown = computed(() => filterItems(props.items, filters.value))
const groups = computed(() => [
  { title: 'Weapons', items: shown.value.filter((i) => i.kind === 'weapon') },
  { title: 'Armour & Shields', items: shown.value.filter((i) => i.kind === 'armor') },
  { title: 'Accessories', items: shown.value.filter((i) => i.kind === 'accessory') },
  { title: 'Everything Else', items: shown.value.filter((i) => i.kind === 'other') },
].filter((g) => g.items.length))
</script>

<template>
  <SheetPanel title="Inventory" icon="ammo-bag">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <ArcaneButton v-if="canAddItems" size="sm" phone-icon label="Add item" icon="health-increase" @click="$emit('add')" />
      <CoinPurse bare :coins="coins" :title="`${name}'s Gold`" class="ms-auto">
        <button v-if="canEditLedger" type="button" class="paper-icon" aria-label="Spend or receive gold" title="Spend or receive gold" aria-haspopup="dialog" @click="$emit('money')">
          <FontAwesomeIcon :icon="faPen" />
        </button>
      </CoinPurse>
    </div>
    <div class="mb-3 grid grid-cols-2 gap-2">
      <input v-model="filters.search" type="search" aria-label="Search the inventory" placeholder="Search…" class="tome-input col-span-2" />
      <select v-model="filters.rarity" aria-label="Rarity" class="tome-input">
        <option value="">Every rarity</option><option v-for="x in RARITIES" :key="x" :value="x">{{ RARITY_LABELS[x] }}</option>
      </select>
      <select v-model="filters.sort" aria-label="Order by" class="tome-input">
        <option v-for="[key, label] in SORT_LIST" :key="key" :value="key">{{ label }}</option>
      </select>
    </div>

    <div :class="['scroll', { 'bag-list': !full }]" tabindex="0" role="group" aria-label="Items">
      <section v-for="g in groups" :key="g.title" class="mb-3 last:mb-0" :aria-label="g.title">
        <h4 class="mb-1.5 font-playfair font-bold text-maroon">{{ g.title }}</h4>
        <div class="grid grid-cols-[minmax(0,1fr)] gap-2">
          <ItemRow
            v-for="i in g.items" :key="i.id" :item="i" compact :warning="'is_proficient' in i && i.is_proficient === false ? 'Not proficient' : undefined"
            :removable="canManage" @open="$emit('open', i)" @remove="$emit('remove', i)"
          />
        </div>
      </section>
      <p v-if="!groups.length" class="py-4 text-center text-sm text-almond">{{ isFiltered ? 'Nothing matches.' : 'The bag is empty.' }}</p>
    </div>
  </SheetPanel>
</template>

<style scoped>
.scroll { display: grid; align-content: start; gap: 0.5rem; overflow-y: auto; padding: 3px; }
.scroll:focus-visible { outline: 2px solid var(--color-maroon); }
.bag-list { max-height: 34rem; }
/* Beside the equipment (CharacterGear.vue, the same width) the panel has a fixed height. */
@container (min-width: 54rem) {
  .bag-list { min-height: 0; max-height: none; flex: 1; }
}
</style>
