<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faExclamation, faInfo, faXmark } from '@fortawesome/free-solid-svg-icons'
import SigilIcon, { type SigilColor } from './SigilIcon.vue'
import { useToastStore, type Toast, type ToastKind } from '@/stores/toast'

// Bottom-right toast stack (mounted once, in App.vue).
//
// Collapsed, the toasts pile up like cards: the newest in front, the two before it peeking out
// above, smaller. Hovering (or focusing) the pile fans them out into a list, and pauses their
// timers. Each toast is Flowbite's toast markup, coloured by the theme tokens in main.css.

const store = useToastStore()

const LOOK: Record<ToastKind, { color: SigilColor; icon: typeof faCheck; border: string }> = {
  success: { color: 'success', icon: faCheck, border: 'border-s-success' },
  error: { color: 'danger', icon: faXmark, border: 'border-s-danger' },
  warning: { color: 'warning', icon: faExclamation, border: 'border-s-warning' },
  info: { color: 'cyan', icon: faInfo, border: 'border-s-cyan' },
}

const PEEK = 12 // px each older toast shows above the one in front when collapsed
const GAP = 10 // px between toasts when fanned out

const expanded = ref(false)
// Measured height of each toast, so the fanned-out list knows where to put each one.
const heights = reactive(new Map<number, number>())

function measure(id: number, el: unknown) {
  if (el instanceof HTMLElement) heights.set(id, el.offsetHeight)
  else heights.delete(id)
}

// depth 0 = newest (front). Older toasts sit behind it.
const layout = computed(() => {
  const list = store.toasts
  const n = list.length
  let offset = 0
  const items: { toast: Toast; depth: number; style: Record<string, string | number> }[] = Array.from({ length: n })
  for (let i = n - 1; i >= 0; i--) {
    const t = list[i]!
    const depth = n - 1 - i
    const style = expanded.value
      ? { transform: `translateY(-${offset}px)`, opacity: 1 }
      : {
          transform: `translateY(-${depth * PEEK}px) scale(${1 - depth * 0.05})`,
          opacity: depth > 2 ? 0 : 1,
        }
    items[i] = { toast: t, depth, style: { ...style, zIndex: n - depth } }
    offset += (heights.get(t.id) ?? 72) + GAP
  }
  return { items, total: Math.max(0, offset - GAP) }
})

// The container's height follows the pile so the hover area matches what you see.
const containerHeight = computed(() => {
  const newest = store.toasts.at(-1)
  if (!newest) return 0
  if (expanded.value) return layout.value.total
  return (heights.get(newest.id) ?? 72) + Math.min(store.toasts.length - 1, 2) * PEEK
})

function open() {
  expanded.value = true
  store.pause()
}
function close() {
  expanded.value = false
  store.resume()
}
</script>

<template>
  <!-- aria-live: screen readers announce new toasts without moving focus. -->
  <section
    aria-label="Notifications"
    aria-live="polite"
    class="fixed right-4 bottom-[calc(var(--bottom-now)+1rem)] z-60 w-[min(22rem,calc(100vw-2rem))] transition-[height] duration-300"
    :style="{ height: `${containerHeight}px` }"
    @mouseenter="open"
    @mouseleave="close"
    @focusin="open"
    @focusout="close"
  >
    <TransitionGroup
      enter-from-class="translate-y-6 opacity-0"
      leave-to-class="translate-x-[110%] opacity-0"
    >
      <div
        v-for="item in layout.items"
        :key="item.toast.id"
        :ref="(el) => measure(item.toast.id, el)"
        class="absolute right-0 bottom-0 w-full origin-bottom transition-all duration-300 ease-out"
        :style="item.style"
        :inert="!expanded && item.depth > 0 ? true : undefined"
      >
        <div
          role="status"
          class="flex w-full items-center gap-3 rounded-base border border-s-4 border-default bg-neutral-primary-soft p-3 pe-2 text-body shadow-[0_10px_28px_#0009]"
          :class="LOOK[item.toast.kind].border"
        >
          <SigilIcon :icon="LOOK[item.toast.kind].icon" :color="LOOK[item.toast.kind].color" :size="36" />

          <div class="min-w-0 flex-1">
            <p class="font-tavern font-bold text-heading">{{ item.toast.title }}</p>
            <p v-if="item.toast.message" class="text-sm text-body-subtle">{{ item.toast.message }}</p>
          </div>

          <button
            type="button"
            class="ms-auto inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-body-subtle hover:bg-neutral-secondary hover:text-heading focus:ring-2 focus:ring-brand focus:outline-none"
            aria-label="Close"
            @click="store.dismiss(item.toast.id)"
          >
            <FontAwesomeIcon :icon="faXmark" class="size-4" />
          </button>
        </div>
      </div>
    </TransitionGroup>
  </section>
</template>
