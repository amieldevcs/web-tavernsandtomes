import { useMediaQuery } from '@vueuse/core'

// Phones and tablets: everything below Tailwind's xl (1280px). There the page has no room for side
// panels and fixed bars, so their actions go in the round button (PageActions.vue).
export const useIsCompact = () => useMediaQuery('(max-width: 1279.98px)')

// Tablets only: a narrow sidebar with the names below the icons.
export const useIsTablet = () => useMediaQuery('(min-width: 744px) and (max-width: 1279.98px)')
