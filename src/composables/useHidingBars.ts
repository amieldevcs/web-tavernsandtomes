import { onScopeDispose, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import { useRoute } from 'vue-router'
import { useUiStore } from '@/stores/ui'

const STEP = 8 // px; less than this is a trembling finger, not a scroll
const TOP = 60 // px; this close to the top they always show
const IDLE = 10_000 // ms without touching anything, then they come back

// Phones: the header and the bottom nav get out of the way while scrolling down (ui.barsHidden).
// They return on scrolling up, on another page, or after ten seconds of doing nothing.
// The styles only react below md, so this can run everywhere. Used once, in App.vue.
export function useHidingBars() {
  const ui = useUiStore()
  const route = useRoute()
  let last = window.scrollY
  let timer: ReturnType<typeof setTimeout> | undefined

  const show = () => (ui.barsHidden = false)
  function wait() {
    clearTimeout(timer)
    if (ui.barsHidden) timer = setTimeout(show, IDLE)
  }

  useEventListener(window, 'scroll', () => {
    // iOS bounces past both ends of the page; that is not a change of direction.
    const end = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0)
    const now = Math.min(Math.max(window.scrollY, 0), end)
    if (now <= TOP) show()
    else if (Math.abs(now - last) < STEP) return wait()
    // Not while a menu of the header is open.
    else ui.barsHidden = now > last && !document.querySelector('#main-header [aria-expanded="true"]')
    last = now
    wait()
  }, { passive: true })
  useEventListener(window, ['pointerdown', 'touchmove', 'keydown'], wait, { passive: true })

  watch(() => route.path, () => { last = 0; show() })
  // On <html>, for whatever else is stuck to the bottom of the screen (--bottom-now in main.css).
  watch(() => ui.barsHidden, (hidden) => document.documentElement.classList.toggle('bars-hidden', hidden))
  onScopeDispose(() => clearTimeout(timer))
}
