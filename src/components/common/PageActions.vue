<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { onClickOutside, useEventListener } from '@vueuse/core'
import { useRoute } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faEllipsisVertical, faXmark } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from './ArcaneButton.vue'
import type { PageAction } from '@/types/pageAction'

// The round button with three dots above the bottom nav (phones): what you can do on this page.
defineOptions({ inheritAttrs: false }) // its place is fixed, a class of the parent means nothing here
defineProps<{ actions: PageAction[] }>()

const id = useId()
const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const toggle = ref<HTMLButtonElement | null>(null)

onClickOutside(root, () => (open.value = false))
watch(() => route.fullPath, () => (open.value = false))
useEventListener(document, 'keydown', (e) => {
  if (e.key !== 'Escape' || !open.value) return
  open.value = false
  toggle.value?.focus()
})

function choose(action: PageAction) {
  open.value = false
  action.onClick?.()
}
</script>

<template>
  <!-- On <body>: a moving page (usePageMotion.ts) would take the button along. -->
  <Teleport to="body">
  <div v-if="actions.length" ref="root" class="page-actions">
    <Transition name="rise">
      <ul v-if="open" :id="id" class="list" aria-label="Actions">
        <li v-for="(a, i) in actions" :key="a.label" :style="{ '--i': actions.length - 1 - i }">
          <ArcaneButton
            :label="a.label" :to="a.to" :icon="a.icon" :icon-type="a.iconType ?? 'rpg'" :intent="a.intent ?? 'secondary'" :tone="a.tone" :arcane-color="a.color"
            class="w-full" :disabled="a.disabled || undefined" @click="choose(a)"
          />
        </li>
      </ul>
    </Transition>
    <button ref="toggle" type="button" class="toggle press" :aria-expanded="open" :aria-controls="id" aria-label="Actions" @click="open = !open">
      <FontAwesomeIcon :key="String(open)" :icon="open ? faXmark : faEllipsisVertical" />
    </button>
  </div>
  </Teleport>
</template>

<style scoped>
.page-actions {
  position: fixed;
  right: 1rem;
  bottom: calc(var(--bottom-now) + 1rem);
  z-index: 25;
  transition: bottom 0.3s;
  animation: arrive 0.3s ease-out;
}
.toggle {
  display: grid;
  width: 3.25rem;
  height: 3.25rem;
  margin-left: auto;
  place-items: center;
  border: 2px solid var(--color-dark-brown);
  border-radius: 50%;
  outline: 1.5px solid var(--color-gold);
  background: linear-gradient(135deg, var(--color-shine), var(--color-gold));
  color: var(--color-dark-brown);
  font-size: 1.25rem;
  box-shadow: 0 4px 14px #000a;
}
.toggle svg { animation: turn 0.2s ease-out; }
@keyframes turn {
  from { opacity: 0; rotate: -90deg; }
}
.toggle:focus-visible { outline-width: 3px; outline-color: var(--color-shine); }

.list {
  position: absolute;
  right: 0;
  bottom: calc(100% + 0.75rem);
  display: grid;
  width: max-content;
  max-height: calc(100dvh - var(--bottom-now) - 6.5rem);
  overflow-y: auto;
  min-width: 14rem;
  gap: 0.5rem;
  border: 1px solid var(--color-gold);
  border-radius: 8px;
  background: var(--color-dark-brown);
  padding: 0.75rem;
  box-shadow: 0 12px 32px #000c;
}
.list :deep(.arcane-button-label) { white-space: nowrap; }
.rise-enter-active, .rise-leave-active { transition: opacity 0.15s, transform 0.15s; }
.rise-enter-from, .rise-leave-to { opacity: 0; transform: translateY(8px); }
.rise-enter-active li { animation: arrive 0.22s ease-out backwards; animation-delay: calc(var(--i) * 35ms); }
@keyframes arrive {
  from { opacity: 0; translate: 0 12px; scale: 0.9; }
}
@media (prefers-reduced-motion: reduce) {
  .page-actions, .rise-enter-active, .rise-leave-active { transition: none; }
  .page-actions, .toggle svg, .rise-enter-active li { animation: none; }
}
</style>
