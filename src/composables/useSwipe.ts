import { useEventListener } from '@vueuse/core'
import type { Ref } from 'vue'

const DISTANCE = 60 // px sideways before it counts
const EDGE = 24 // px; from the edge of the screen the phone itself goes back a page

// Something under the finger that scrolls sideways itself (a wide table).
function scrollsSideways(el: Element | null, until: Element): boolean {
  for (; el && el !== until; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

// Calls back with 1 for a swipe to the left (= next) and -1 for one to the right (= previous).
// Fingers only, so nothing changes with a mouse. Mostly vertical movement is scrolling.
export function useSwipe(area: Ref<HTMLElement | null>, onSwipe: (step: 1 | -1) => void) {
  let start: { x: number; y: number } | null = null

  useEventListener(area, 'touchstart', (e: TouchEvent) => {
    const touch = e.touches[0]
    const target = e.target as Element
    start = null
    if (!touch || e.touches.length > 1 || touch.clientX < EDGE || touch.clientX > window.innerWidth - EDGE) return
    if (target.closest('dialog, input, textarea, select, [contenteditable]') || scrollsSideways(target, area.value!)) return
    start = { x: touch.clientX, y: touch.clientY }
  }, { passive: true })
  useEventListener(area, 'touchcancel', () => (start = null), { passive: true })
  useEventListener(area, 'touchend', (e: TouchEvent) => {
    const touch = e.changedTouches[0]
    if (!start || !touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    start = null
    if (Math.abs(dx) >= DISTANCE && Math.abs(dx) > Math.abs(dy) * 2) onSwipe(dx < 0 ? 1 : -1)
  }, { passive: true })
}
