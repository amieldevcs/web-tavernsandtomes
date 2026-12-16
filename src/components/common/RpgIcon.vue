<script setup lang="ts">
import { computed } from 'vue'

// defineProps declares what the parent is allowed to pass in.
const props = defineProps<{
  name: string            // e.g. "sword" -> ra-sword
  size?: 'lg' | '2x' | '3x' | '4x' | '5x'
  fixedWidth?: boolean
  spin?: boolean
  label?: string          // set when the icon means something on its own
}>()

// computed() rebuilds the class list whenever a prop changes.
const classes = computed(() => [
  'ra',
  `ra-${props.name}`,
  props.size && `ra-${props.size}`,
  props.fixedWidth && 'ra-fw',
  props.spin && 'ra-spin',
])
</script>
<template>
  <i
    :class="classes"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  ></i>
</template>