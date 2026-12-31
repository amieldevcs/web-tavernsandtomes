import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'

// Layout state shared by the sidebar, the header and <main> (they all need the sidebar width), and
// the quick logs on the session page. Kept in localStorage so it stays the way the user left it.
export const useUiStore = defineStore('ui', () => {
  const sidebarCollapsed = useLocalStorage('tt.sidebarCollapsed', false)

  // The quick logs at the bottom of the session page. 0 = never resized, so the normal height.
  const quickLogsHeight = useLocalStorage('tt.quickLogsHeight', 0)
  const quickLogsHidden = useLocalStorage('tt.quickLogsHidden', false)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  // Phones: the header and the bottom nav are out of the way (useHidingBars.ts).
  const barsHidden = ref(false)
  // In pixels, measured by MainHeader. For what sticks right below it.
  const headerHeight = ref(80)

  // md: prefixed so phones, which have the bottom nav instead of the sidebar, use the full width.
  // Tablets (below xl) always have the narrow sidebar.
  // Full strings (not built from pieces) so Tailwind can find the classes in this file.
  const mainOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:ml-24' : 'md:ml-24 xl:ml-[17vw]'))
  const headerOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:start-24' : 'md:start-24 xl:start-[17vw]'))

  return { barsHidden, headerHeight, quickLogsHeight, quickLogsHidden, sidebarCollapsed, toggleSidebar, mainOffsetClass, headerOffsetClass }
})
