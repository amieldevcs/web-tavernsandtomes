import { useMediaQuery } from '@vueuse/core'

// Phones: everything below Tailwind's md (768px), where the bottom nav replaces the sidebar.
// For what differs only in looks, use the max-md: classes instead.
export const useIsPhone = () => useMediaQuery('(max-width: 767.98px)')
