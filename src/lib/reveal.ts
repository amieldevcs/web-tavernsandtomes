import { nextTick, type ComponentPublicInstance } from 'vue'

// Brings a panel into view after it changed, e.g. when the round button opened its form.
export async function reveal(panel: ComponentPublicInstance | null) {
  await nextTick()
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ;(panel?.$el as HTMLElement | undefined)?.scrollIntoView?.({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
}
