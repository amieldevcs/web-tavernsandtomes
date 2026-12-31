<script setup lang="ts">
import { computed } from 'vue'
import { faBolt, faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

// ✓ and ✗ (and ⚡ for a critical hit), only icons. Clicking the lit one again clears it, so "not
// written down" stays possible. Made to sit at the end of a row of boxes.
const model = defineModel<'' | 'pass' | 'fail' | 'crit'>({ required: true })
const props = withDefaults(defineProps<{ label: string; pass?: string; fail?: string; crit?: string }>(), { pass: 'Passed', fail: 'Failed' })

const buttons = computed(() => [
  ...(props.crit ? [{ value: 'crit' as const, label: props.crit, icon: faBolt, on: 'bg-gold text-ink', hover: 'hover:bg-gold/50' }] : []),
  { value: 'pass' as const, label: props.pass, icon: faCheck, on: 'bg-green text-ink', hover: 'hover:bg-green/60 hover:text-ink' },
  { value: 'fail' as const, label: props.fail, icon: faXmark, on: 'bg-red text-cream', hover: 'hover:bg-red/70 hover:text-cream' },
])
</script>

<template>
  <div role="group" :aria-label="label" class="flex shrink-0">
    <button
      v-for="b in buttons" :key="b.value" type="button" :aria-label="b.label" :aria-pressed="model === b.value"
      class="grid w-8 cursor-pointer place-items-center border border-l-0 border-gold transition-colors duration-150 last:rounded-r focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
      :class="model === b.value ? b.on : ['bg-parchment/90 text-almond', b.hover]"
      @click="model = model === b.value ? '' : b.value"
    >
      <FontAwesomeIcon :icon="b.icon" class="size-3.5" />
    </button>
  </div>
</template>
