<script setup lang="ts">
import { ref, watch } from 'vue'

// One spell slot: a magic flame in a ring. It burns while its magic is there and goes out once it
// is used.
// The parent sets the colour with --rune.
const props = defineProps<{ lit: boolean; label: string; disabled?: boolean }>()
defineEmits<{ use: [] }>()

// The flash of a spell being cast. Only on the change itself, not for slots that were already used
// when the page opened.
const bursting = ref(false)
watch(() => props.lit, (lit) => { bursting.value = !lit })
</script>

<template>
  <button
    type="button" class="rune" :class="{ lit, bursting }" :disabled="disabled" :aria-label="label" :title="disabled ? undefined : label"
    @click="$emit('use')" @animationend.self="bursting = false"
  >
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="16" cy="16" r="14" stroke-width="1.4" />
      <circle cx="16" cy="16" r="11.5" stroke-width="0.8" stroke-dasharray="1.5 2.1" />
      <!-- Starts above the circle (y below 0): the tip rises out of it. -->
      <g class="flame" stroke="none">
        <path class="outer" d="M16 -6C18 2 25 7 25 16C25 22 21 26.5 16 26.5C11 26.5 7 22 7 16C7 11.5 9.5 9 11 4.5C12 7.5 13 9 14 9.5C13.3 4 14 -1 16 -6Z" />
        <path class="inner" d="M16.5 9C17.5 13 21 15 21 19.5C21 23 18.8 25 16 25C13.2 25 11 23 11 19.8C11 17 12.8 15.8 13.6 13.6C14.3 15 15 15.4 15.5 15.6C15.2 13 15.6 11 16.5 9Z" />
      </g>
    </svg>
  </button>
</template>

<style scoped>
.rune {
  position: relative;
  display: grid;
  width: 2.1rem;
  height: 2.1rem;
  flex: none;
  place-items: center;
  border-radius: 50%;
  color: #7d6a54;
  transition: color 0.4s, transform 0.15s;
}
.rune svg { position: relative; width: 100%; height: 100%; overflow: visible; opacity: 0.6; transition: opacity 0.4s, filter 0.4s; }
.flame { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(0.6); transition: transform 0.4s; }
.outer { fill: #6b5946; transition: fill 0.4s; }
.inner { fill: #2b1c12; transition: fill 0.4s; }

.lit { color: color-mix(in srgb, var(--rune) 55%, white); }
.lit svg { opacity: 1; filter: drop-shadow(0 0 3px var(--rune)); }
/* At this size only the tip comes out of the ring. */
.lit .flame { transform: scale(0.87); }
.lit .outer { fill: var(--rune); }
.lit .inner { fill: color-mix(in srgb, var(--rune) 15%, white); }

/* The glow behind the flame. */
.rune::before {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--rune) 75%, transparent), transparent 70%);
  opacity: 0;
  transition: opacity 0.4s;
}
.lit::before { opacity: 0.6; }

/* The ring that flies off when the slot is used. */
.bursting::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 2px solid var(--rune);
  border-radius: 50%;
  box-shadow: 0 0 12px var(--rune), inset 0 0 12px var(--rune);
  animation: burst 0.6s ease-out forwards;
  pointer-events: none;
}
@keyframes burst { to { opacity: 0; transform: scale(1.9); } }

.rune:not(:disabled) { cursor: pointer; }
.rune:not(:disabled):hover { transform: scale(1.12); }
.rune:not(:disabled):active { transform: scale(0.92); }
.rune:not(.lit):not(:disabled):hover { color: var(--rune); }
.rune:focus-visible { outline: 2px solid var(--color-shine); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .bursting::after { display: none; }
  .rune, .flame { transition: none; }
}
</style>
