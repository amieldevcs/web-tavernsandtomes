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
    <span v-for="t in tags" :key="t.text" class="tag" :class="t.look">{{ t.text }}</span>
  </span>
</template>

<style scoped>
.tag {
  border: 1px solid;
  border-radius: 3px;
  padding: 0 0.4rem;
  font-size: 0.68rem;
  font-weight: 700;
  line-height: 1.55;
  text-transform: capitalize;
  white-space: nowrap;
}
.magic { border-color: #a55cf0; background: #351c4d; color: #dcbcff; }
.attuned { border-color: #51d8fe; background: #0f3b4a; color: #a5ebff; box-shadow: 0 0 6px #51d8fe66; }
.needs { border-color: #4c7d8d; background: #14262d; color: #a9cdd9; }
.quest { border-color: var(--color-gold); background: #4a3408; color: var(--color-shine); }
.plain { border-color: #6a553a; background: #2b1c12; color: #dccbb0; }
</style>
