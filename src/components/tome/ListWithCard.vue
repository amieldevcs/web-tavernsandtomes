<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import RpgIcon from '@/components/common/RpgIcon.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'

// A list with the card of the selected row: beside the list when there is room, in a popup over
// it otherwise. The card stays in view while the list scrolls; a page with something of its own
// stuck above it sets --card-top, so the card stops below that.
const props = defineProps<{
  label: string // "Items"
  title: string // of the popup: "Item"
  selected: boolean
  hint: string // where the card comes when nothing is selected
}>()
const emit = defineEmits<{ close: [] }>()

const isWide = useMediaQuery('(min-width: 1280px)')
const popup = computed({ get: () => !isWide.value && props.selected, set: (v) => { if (!v) emit('close') } })
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
    <section class="tome" :aria-label="label"><slot /></section>

    <aside v-if="isWide" class="sticky top-(--card-top,6rem) max-h-[calc(100dvh-var(--card-top,6rem)-5rem)] overflow-y-auto rounded-[10px]" :aria-label="`Selected ${title.toLowerCase()}`">
      <slot v-if="selected" name="card" />
      <div v-else class="tome grid min-h-72 place-items-center text-center text-[#cdb994]">
        <div><RpgIcon name="book" class="text-6xl text-gold/60" /><p class="mt-3">{{ hint }}</p></div>
      </div>
    </aside>
    <TavernDialog v-model:open="popup" :title="title" size="sm"><slot name="card" /></TavernDialog>
  </div>
</template>
