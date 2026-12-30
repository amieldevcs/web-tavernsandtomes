import { nextTick } from 'vue'
import { useRouter, type RouteLocationNormalized } from 'vue-router'
import { useMediaQuery } from '@vueuse/core'
import { useIsPhone } from './useIsPhone'

// The order of the bottom nav: a page further to the right comes in from the right.
const ORDER = ['/campaign', '/game-sessions', '/characters', '/inventory', '/spells']
const place = (r: RouteLocationNormalized) => ORDER.findIndex((base) => r.path === base || r.path.startsWith(`${base}/`))

// The sections of one page are in the order of its child routes.
const section = (r: RouteLocationNormalized) => (r.matched[0]?.children ?? []).findIndex((child) => child.name === r.name)

// Phones: the blocks of a new page slide in one after the other, like in an app. Animated from here
// and not with <Transition>, because pages have several roots and must not be mounted again.
// Another section of the same page only moves the section: what is in [data-motion], or else
// everything below the first block. [data-still] never moves (it holds something position: fixed).
export function usePageMotion(main: () => HTMLElement | null) {
  const isPhone = useIsPhone()
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')

  useRouter().afterEach(async (to, from, failure) => {
    if (failure || !isPhone.value || calm.value || to.path === from.path) return
    await nextTick()
    const root = main()
    if (!root) return

    const samePage = to.matched[0] === from.matched[0]
    const inside = samePage ? root.querySelector('[data-motion]') : null
    const blocks = [...(inside ?? root).children].slice(samePage && !inside ? 1 : 0)

    const [a, b] = samePage ? [section(from), section(to)] : [place(from), place(to)]
    const start = a < 0 || b < 0 || a === b ? '0 14px' : a < b ? '28px 0' : '-28px 0'
    blocks.filter((el) => !el.matches('[data-still]')).slice(0, 8).forEach((el, i) => {
      el.animate([{ opacity: 0, translate: start }, { opacity: 1, translate: '0 0' }], {
        duration: 260, delay: i * 35, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards',
      })
    })
  })
}
