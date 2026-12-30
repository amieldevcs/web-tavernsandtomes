<script setup lang="ts">
import { computed } from 'vue'
import type { OwnedItem } from '@/types/inventory'

// Magical, attuned, and the item's tags. `short` = only the first two kinds, for tight lists.
const props = defineProps<{
  item: Pick<OwnedItem, 'is_magical' | 'requires_attunement' | 'tags'> & { is_attuned?: boolean }
  short?: boolean
}>()

const tags = computed(() => [
  ...(props.item.is_magical ? [{ text: 'Magical', look: 'magic' }] : []),
  ...(props.item.is_attuned
    ? [{ text: 'Attuned', look: 'attuned' }]
    : props.item.requires_attunement ? [{ text: 'Requires attunement', look: 'needs' }] : []),
  ...(props.short ? [] : props.item.tags.map((text) => ({ text, look: text === 'quest item' ? 'quest' : 'plain' }))),
])
</script>

<template>
  <span v-if="tags.length" class="flex flex-wrap gap-1">
    <span v-for="t in tags" :key="t.text" class="tome-tag" :class="t.look">{{ t.text }}</span>
  </span>
</template>
