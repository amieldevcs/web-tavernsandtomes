<script setup lang="ts">
import { computed, ref } from 'vue'
import { faSliders } from '@fortawesome/free-solid-svg-icons'
import GlyphButton from '@/components/common/GlyphButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import { SCHOOLS, TIMES, emptySpellFilters, levelLabel, type SpellFilters } from '@/lib/spells'

// Like the inventory's: the first choice as buttons (there the kind, here the level), a search
// box, and the rest behind "More filters".
const filters = defineModel<SpellFilters>({ required: true })
defineProps<{ levels: number[] }>() // the ones there are spells for

const moreOpen = ref(false)
const count = computed(() => (['school', 'time', 'special'] as const).filter((k) => filters.value[k]).length)
function clear() {
  const { school, time, special } = emptySpellFilters()
  Object.assign(filters.value, { school, time, special })
}
</script>

<template>
  <div class="mb-3 flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Spell level">
      <button type="button" class="tome-button" :aria-pressed="filters.level === null" @click="filters.level = null">All</button>
      <button
        v-for="l in levels" :key="l" type="button" class="tome-button" :aria-pressed="filters.level === l" :aria-label="levelLabel(l)" :title="levelLabel(l)"
        @click="filters.level = l"
      >{{ l || 'Cantrips' }}</button>
    </div>

    <div class="flex flex-wrap items-stretch gap-2">
      <input v-model="filters.search" type="search" aria-label="Search spells" placeholder="Search name, damage, description…" class="tome-input min-w-0 flex-1 max-sm:basis-full" />
      <GlyphButton
        :label="count ? `Filters (${count})` : 'More filters'" size="sm" phone-icon :icon="faSliders" icon-type="fontawesome" :active="count > 0" aria-haspopup="dialog"
        @click="moreOpen = true"
      />
    </div>

    <TavernDialog v-model:open="moreOpen" title="Filters" size="sm">
      <form class="grid gap-4" @submit.prevent="moreOpen = false">
        <div>
          <label for="spell-school" class="tome-label">School</label>
          <select id="spell-school" v-model="filters.school" class="tome-input">
            <option value="">Every school</option><option v-for="s in SCHOOLS" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div>
          <label for="spell-time" class="tome-label">Casting time</label>
          <select id="spell-time" v-model="filters.time" class="tome-input">
            <option value="">Any</option><option v-for="(label, key) in TIMES" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <div>
          <label for="spell-special" class="tome-label">Properties</label>
          <select id="spell-special" v-model="filters.special" class="tome-input">
            <option value="">All spells</option><option value="damage">Deals damage</option><option value="healing">Heals</option>
            <option value="attack">Spell attack</option><option value="save">Saving throw</option>
            <option value="concentration">Concentration</option><option value="no-concentration">No concentration</option><option value="ritual">Ritual</option>
          </select>
        </div>
        <div class="flex justify-between gap-2">
          <button type="button" class="tome-button" :disabled="!count" @click="clear">Clear</button>
          <button type="submit" class="tome-button">Show spells</button>
        </div>
      </form>
    </TavernDialog>
  </div>
</template>
