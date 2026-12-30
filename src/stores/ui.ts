import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'

// Layout state shared by the sidebar, the header and <main> (they all need the sidebar width).
// Kept in localStorage so the sidebar stays the way the user left it.
export const useUiStore = defineStore('ui', () => {
  const sidebarCollapsed = useLocalStorage('tt.sidebarCollapsed', false)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  // Phones: the header and the bottom nav are out of the way (useHidingBars.ts).
  const barsHidden = ref(false)

  // md: prefixed so phones, which have the bottom nav instead of the sidebar, use the full width.
  // Full strings (not built from pieces) so Tailwind can find the classes in this file.
  const mainOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:ml-24' : 'md:ml-[17vw]'))
  const headerOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:start-24' : 'md:start-[17vw]'))

  return { barsHidden, sidebarCollapsed, toggleSidebar, mainOffsetClass, headerOffsetClass }
})
