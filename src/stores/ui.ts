import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'

// Layout state shared by the sidebar, the header and <main> (they all need the sidebar width).
// Kept in localStorage so the sidebar stays the way the user left it.
export const useUiStore = defineStore('ui', () => {
  const sidebarCollapsed = useLocalStorage('tt.sidebarCollapsed', false)

  // The slide-over menu on phones. Not remembered: it starts closed.
  const sidebarOpen = ref(false)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  // md: prefixed so phones keep the slide-over sidebar and full-width content.
  // Full strings (not built from pieces) so Tailwind can find the classes in this file.
  const mainOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:ml-24' : 'md:ml-[17vw]'))
  const headerOffsetClass = computed(() => (sidebarCollapsed.value ? 'md:start-24' : 'md:start-[17vw]'))

  return { sidebarCollapsed, sidebarOpen, toggleSidebar, mainOffsetClass, headerOffsetClass }
})
