<script setup lang="ts">
import RpgIcon from '@/components/common/RpgIcon.vue'
import type { PartyMember } from '@/lib/characters'

// Who is at the table: one click takes somebody off or puts them back. v-model is the ids of the
// characters who are there. Used when a session starts, and on its page for who comes late or leaves.
const model = defineModel<number[]>({ required: true })
defineProps<{
  players: PartyMember[] // only those with a character, the others have no id to save
  grid?: boolean // three in a row, all equally wide
}>()

const toggle = (id: number) => (model.value = model.value.includes(id) ? model.value.filter((i) => i !== id) : [...model.value, id])
</script>

<template>
  <div :class="grid ? 'grid auto-rows-fr grid-cols-3 gap-2 max-md:gap-1.5' : 'flex flex-wrap gap-2'">
    <label v-for="p in players" :key="p.userId" class="relative max-w-full cursor-pointer">
      <input :checked="model.includes(p.characterId!)" class="peer sr-only" type="checkbox" @change="toggle(p.characterId!)" />
      <span class="flex h-full min-h-8 items-center gap-1.5 rounded-lg border border-paper-edge bg-parchment/80 px-2.5 text-sm font-semibold text-ink wrap-anywhere transition-colors duration-200 peer-checked:border-green peer-checked:bg-green peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold" :class="{ 'max-md:px-2 max-md:text-xs': grid }">
        <!-- On a phone a third of the window is only just enough for the name. -->
        <RpgIcon name="helmet" :class="{ 'max-md:hidden': grid }" />
        <span class="flex flex-col py-0.5 leading-tight">
          <span>{{ p.name }}</span>
          <span v-if="p.className" class="text-[11px] font-normal opacity-70">{{ p.className }}</span>
        </span>
      </span>
    </label>
  </div>
</template>
