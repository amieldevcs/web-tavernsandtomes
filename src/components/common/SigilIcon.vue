<script setup lang="ts">
import { computed, type Component } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import RpgIcon from './RpgIcon.vue'

// A glowing icon inside a broken ring (a long arc, a gap, a short arc): the round
// "sigil" badges used for classes, conditions, toasts and the character steps.
//
// Colours come only from main.css: `color` is the name of a --color-* variable and is
// applied as an inline CSS variable, so no Tailwind class has to be generated for it.
// Icons come only from the libraries the app already uses (rpg-awesome, Font Awesome
// solid, material-symbols via unplugin-icons).

export type SigilColor =
  | 'gold' | 'yellow' | 'shine' | 'cream' | 'parchment' | 'stone' | 'timber'
  | 'blue' | 'cyan' | 'green' | 'lime' | 'purple' | 'pink' | 'red' | 'orange' | 'crimson'
  // Intents (main.css --color-success etc.)
  | 'success' | 'secondary' | 'warning' | 'danger' | 'primary'

const props = withDefaults(defineProps<{
  // rpg-awesome name ('sword'), a Font Awesome definition (faCheck) or a material component.
  icon: string | IconDefinition | Component
  iconType?: 'rpg' | 'fontawesome' | 'material'
  color?: SigilColor
  // Pixel size of the whole badge (ring included).
  size?: number
  // Soft neon glow around ring and icon. Off for small, dense lists.
  glow?: boolean
  // Dark disc behind the icon, for use on light (parchment) backgrounds.
  filled?: boolean
  // Accessible name. Leave out when a text label sits next to the sigil.
  label?: string
}>(), {
  iconType: undefined,
  color: 'gold',
  size: 48,
  glow: true,
  filled: false,
  label: undefined,
})

// Strings are rpg-awesome names; FA definitions are objects with an `icon` array;
// anything else is a Vue component (material-symbols).
const kind = computed(() => {
  if (props.iconType) return props.iconType
  if (typeof props.icon === 'string') return 'rpg'
  if (typeof props.icon === 'object' && 'icon' in props.icon && 'prefix' in props.icon) return 'fontawesome'
  return 'material'
})

const style = computed(() => ({
  '--sigil-color': `var(--color-${props.color})`,
  width: `${props.size}px`,
  height: `${props.size}px`,
  // Icon at ~42% of the badge, like the reference artwork.
  fontSize: `${Math.round(props.size * 0.42)}px`,
}))
</script>

<template>
  <span
    class="relative inline-grid shrink-0 place-items-center text-(--sigil-color)"
    :class="glow ? 'drop-shadow-[0_0_4px_var(--sigil-color)]' : ''"
    :style="style"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <!-- The ring. pathLength=100 lets the dash pattern be written in percent of the circle:
         72% main arc, 7% gap, 12% short arc, 9% gap. The rotation puts the short arc at the
         lower left, where the reference art has it. -->
    <svg viewBox="0 0 100 100" class="absolute inset-0 size-full overflow-visible" aria-hidden="true">
      <circle v-if="filled" cx="50" cy="50" r="41" class="fill-dark-brown" />
      <circle
        cx="50" cy="50" r="44"
        fill="none"
        stroke="currentColor"
        stroke-width="6"
        stroke-linecap="round"
        pathLength="100"
        stroke-dasharray="72 7 12 9"
        transform="rotate(-172 50 50)"
      />
    </svg>

    <RpgIcon v-if="kind === 'rpg'" :name="icon as string" class="relative leading-none" />
    <FontAwesomeIcon v-else-if="kind === 'fontawesome'" :icon="icon as IconDefinition" class="relative h-[1em]" />
    <component :is="icon" v-else class="relative size-[1.15em]" />
  </span>
</template>
