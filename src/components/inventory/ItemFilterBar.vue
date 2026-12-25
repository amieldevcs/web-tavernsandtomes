<script setup lang="ts">
import { computed, ref } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { faArrowDownWideShort, faDiceD20, faSliders } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import { GROUPS, RARITY_LABELS, emptyFilters, type Group, type ItemFilters } from '@/lib/items'
import { RARITIES, type InventoryCharacter } from '@/types/inventory'

// Kinds as icons and a search box; the rest is behind "More filters" and the sort icon.
const filters = defineModel<ItemFilters>({ required: true })
defineProps<{ characters: InventoryCharacter[]; tags: string[] }>()

const SORTS: Record<ItemFilters['sort'], string> = {
  name: 'Name', rarity: 'Rarest first', value: 'Most valuable first', quantity: 'Largest stack first',
}
const SORT_LIST = Object.entries(SORTS) as [ItemFilters['sort'], string][]

const moreOpen = ref(false)
const count = computed(() => {
  const empty = emptyFilters()
  return (['owner', 'rarity', 'tag', 'special'] as const).filter((k) => filters.value[k] !== empty[k]).length
})
// Only what the popup holds; the search and the kind stay.
function clear() {
  const { owner, rarity, tag, special } = emptyFilters()
  Object.assign(filters.value, { owner, rarity, tag, special })
}

const sortOpen = ref(false)
const sortMenu = ref<HTMLElement | null>(null)
onClickOutside(sortMenu, () => (sortOpen.value = false))
function sortBy(key: ItemFilters['sort']) {
  filters.value.sort = key
  sortOpen.value = false
}
</script>

<template>
  <div class="mb-3 flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Kind of item">
      <GlyphButton
        v-for="(g, key) in GROUPS" :key="key" label="" size="sm" :icon="g.icon === 'd20' ? faDiceD20 : g.icon" :icon-type="g.icon === 'd20' ? 'fontawesome' : 'rpg'"
        :active="filters.group === key" :aria-pressed="filters.group === key" :aria-label="g.label" :title="g.label" @click="filters.group = key as Group"
      />
      <h2 class="ms-1 font-tavern text-xl text-shine">{{ GROUPS[filters.group].label }}</h2>
    </div>

    <div class="flex flex-wrap items-stretch gap-2">
      <input v-model="filters.search" type="search" aria-label="Search items" placeholder="Search name, tag, description…" class="tome-input min-w-0 flex-1 max-sm:basis-full" />
      <GlyphButton
        :label="count ? `Filters (${count})` : 'More filters'" size="sm" :icon="faSliders" icon-type="fontawesome" :active="count > 0" aria-haspopup="dialog"
        @click="moreOpen = true"
      />
      <div ref="sortMenu" class="relative flex" @keydown.esc="sortOpen = false">
        <GlyphButton
          label="" size="sm" :icon="faArrowDownWideShort" icon-type="fontawesome" :active="sortOpen" :aria-expanded="sortOpen"
          :aria-label="`Sort by: ${SORTS[filters.sort]}`" :title="`Sort by: ${SORTS[filters.sort]}`" @click="sortOpen = !sortOpen"
        />
        <ul v-if="sortOpen" class="absolute top-full right-0 z-10 mt-1 w-52 rounded border border-gold bg-leather py-1 shadow-lg">
          <li v-for="[key, label] in SORT_LIST" :key="key">
            <button
              type="button" class="w-full px-3 py-1.5 text-left text-sm hover:bg-gold/25 focus-visible:bg-gold/25" :class="filters.sort === key ? 'font-bold text-shine' : 'text-parchment'"
              :aria-pressed="filters.sort === key" @click="sortBy(key)"
            >{{ label }}</button>
          </li>
        </ul>
      </div>
    </div>

    <TavernDialog v-model:open="moreOpen" title="Filters" size="sm">
      <form class="grid gap-4" @submit.prevent="moreOpen = false">
        <div>
          <label for="filter-owner" class="tome-label">Who has it</label>
          <select id="filter-owner" v-model="filters.owner" class="tome-input">
            <option value="all">Everyone and the party</option><option value="party">Party inventory</option>
            <option v-for="c in characters" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label for="filter-rarity" class="tome-label">Rarity</label>
          <select id="filter-rarity" v-model="filters.rarity" class="tome-input">
            <option value="">Every rarity</option><option v-for="r in RARITIES" :key="r" :value="r">{{ RARITY_LABELS[r] }}</option>
          </select>
        </div>
        <div>
          <label for="filter-special" class="tome-label">Properties</label>
          <select id="filter-special" v-model="filters.special" class="tome-input">
            <option value="">All items</option><option value="magical">Magical</option><option value="nonmagical">Non-magical</option>
            <option value="attunement">Requires attunement</option><option value="equipped">Equipped</option>
          </select>
        </div>
        <div>
          <label for="filter-tag" class="tome-label">Tag</label>
          <select id="filter-tag" v-model="filters.tag" class="tome-input capitalize">
            <option value="">Every tag</option><option v-for="t in tags" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="flex justify-between gap-2">
          <ArcaneButton size="sm" label="Clear" icon="recycle" arcane-color="orange" :disabled="!count" @click="clear" />
          <ArcaneButton type="submit" size="sm" label="Show items" icon="telescope" />
        </div>
      </form>
    </TavernDialog>
  </div>
</template>
