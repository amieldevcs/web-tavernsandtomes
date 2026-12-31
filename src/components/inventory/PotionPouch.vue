<script setup lang="ts">
import ItemRow from './ItemRow.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import { totalQuantity } from '@/lib/items'
import type { OwnedItem } from '@/types/inventory'

// The potions a character carries. Beside their equipment, or in a full-screen dialog on phones (`full`).
defineProps<{ items: OwnedItem[]; limit: number; removable: boolean; full?: boolean }>()
defineEmits<{ open: [item: OwnedItem]; remove: [item: OwnedItem] }>()
</script>

<template>
  <SheetPanel title="Potion Pouch" icon="potion">
    <p class="mb-2 text-center text-sm font-bold text-almond">{{ totalQuantity(items) }} of {{ limit }} potions</p>
    <div v-if="items.length" class="scroll" :class="{ 'max-h-44': !full }" tabindex="0" role="group" aria-label="Potions">
      <ItemRow v-for="i in items" :key="i.id" :item="i" compact :removable="removable" @open="$emit('open', i)" @remove="$emit('remove', i)" />
    </div>
    <p v-else class="py-2 text-center text-sm text-almond">No potions in the pouch.</p>
  </SheetPanel>
</template>

<style scoped>
.scroll { display: grid; align-content: start; gap: 0.5rem; overflow-y: auto; padding: 3px; }
.scroll:focus-visible { outline: 2px solid var(--color-maroon); }
</style>
