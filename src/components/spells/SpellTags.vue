<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_LABELS, type SpellStatus } from '@/lib/spells'
import type { Spell } from '@/types/spells'

const props = defineProps<{ spell: Pick<Spell, 'concentration' | 'ritual'>; status?: SpellStatus }>()

const LOOKS = { always: 'quest', prepared: 'ready', known: 'ready', book: 'plain' } as const
const tags = computed(() => [
  ...(props.status ? [{ text: STATUS_LABELS[props.status], look: LOOKS[props.status] }] : []),
  ...(props.spell.concentration ? [{ text: 'Concentration', look: 'attuned' }] : []),
  ...(props.spell.ritual ? [{ text: 'Ritual', look: 'magic' }] : []),
])
</script>

<template>
  <span v-if="tags.length" class="flex flex-wrap gap-1"><span v-for="t in tags" :key="t.text" class="tome-tag" :class="t.look">{{ t.text }}</span></span>
</template>
