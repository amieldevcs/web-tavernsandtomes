import { useMediaQuery } from '@vueuse/core'

// Phones: everything below Tailwind's md (744px), where the bottom nav replaces the sidebar.
// For what differs only in looks, use the max-md: classes instead.
export const useIsPhone = () => useMediaQuery('(max-width: 743.98px)')
