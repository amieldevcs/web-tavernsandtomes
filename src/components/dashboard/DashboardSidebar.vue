<script setup lang="ts">
import logoCompact from '@/assets/logos/logo-compact.svg'
import logoFull from '@/assets/logos/logo-color.svg'
import {
  faAnglesLeft,
  faAnglesRight,
} from '@fortawesome/free-solid-svg-icons'
import Tooltip from '../common/Tooltip.vue'
import { useIsTablet } from '@/composables/useIsCompact'
import { useUiStore } from '@/stores/ui'
import { usePlayerIdentity } from '@/composables/usePlayerIdentity'
import PlayerAvatar from '../common/PlayerAvatar.vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed } from 'vue'
import Separator from '../elements/Separator.vue'
import { useAuthStore } from '@/stores/auth.ts'
import SidebarNav from '../common/SidebarNav.vue'
import { RouterLink } from 'vue-router'
import { navIcon, useNavLinks } from '@/composables/useNavLinks'

const auth = useAuthStore()
const ui = useUiStore()

// Tablets always have the narrow one, with the names below the icons.
const isTablet = useIsTablet()
const collapsed = computed(() => ui.sidebarCollapsed || isTablet.value)

// Character name + picture once the character exists, the account otherwise.
const { displayName, roleLabel } = usePlayerIdentity()

const links = useNavLinks()
</script>

<template>
  <!-- From md on. Phones have the bottom nav (BottomNav.vue). -->
  <aside
    id="dashboard-sidebar"
    class="fixed top-0 bottom-0 left-0 z-30 hidden border-r border-gold bg-element-base transition-[width] duration-300 md:block"
    :class="collapsed ? 'w-24' : 'w-[17vw]'"
    aria-label="Dashboard sidebar"
  >
    <!-- Collapse / expand: a small gold tab on the sidebar's right edge (desktop only). -->
    <Tooltip :text="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" placement="right" class="absolute top-28 -right-3.5 z-10 hidden xl:block">
      <button
        type="button"
        class="grid size-7 place-items-center rounded-full border border-gold bg-leather text-yellow shadow-[0_0_8px_#0009] transition hover:bg-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        :aria-expanded="!collapsed"
        aria-controls="dashboard-sidebar"
        :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        @click="ui.toggleSidebar()"
      >
        <FontAwesomeIcon :icon="collapsed ? faAnglesRight : faAnglesLeft" class="size-3" />
      </button>
    </Tooltip>

    <div class="m-3 h-[98vh] rounded-lg max-xl:m-2 bg-leather/80">
      <div class="flex h-full flex-col overflow-x-hidden overflow-y-auto px-2 py-5 max-xl:px-0.5 max-xl:py-3">
        <RouterLink :to="{ name: 'home' }" class="flex flex-row flex-wrap items-center justify-center gap-2">
          <img
            :src="collapsed ? logoCompact : logoFull"
            class="block transition-[width,height] duration-300"
            :class="collapsed ? 'size-12' : 'size-28'"
            alt="Taverns&Tomes Logo"
          />
          <!-- Collapsed: just "T&T" under the logo. Expanded: the full name. -->
          <span v-if="collapsed" class="block w-full text-center font-tavern text-lg font-semibold text-cream">
            T<span class="font-playfair text-gold">&</span>T
          </span>
          <div v-else>
            <span class="block self-center font-tavern text-[22px] font-semibold whitespace-nowrap text-cream">Taverns<span class="font-playfair text-gold">&</span>Tomes</span>
          </div>
        </RouterLink>

        <section class="mb-8 max-xl:mb-2">
          <Separator class="mx-auto" />

          <h3 class="ms-3 text-[13px] font-bold text-almond uppercase" :class="collapsed ? 'sr-only' : ''">Tavern</h3>

          <ul class="space-y-2 font-medium max-xl:space-y-1">
            <li v-for="item in links" :key="item.key">
              <SidebarNav
                :label="isTablet ? item.short : item.label"
                :to="item.to"
                :activeBase="item.activeBase"
                :icon="item.icon"
                :color="item.color"
                :collapsed="collapsed && !isTablet"
                :stacked="isTablet"
                :sidebarIcon="navIcon(item)"
              />
            </li>
          </ul>

          <Separator v-if="!isTablet" class="mx-auto" />
        </section>

        <div v-if="auth.user" class="mt-auto">
          <p v-if="!collapsed" class="mb-2 px-2 text-xs font-bold tracking-[.21em] text-stone uppercase">Seated as</p>
          <Tooltip :text="displayName" placement="right" :disabled="!collapsed" class="block">
            <RouterLink
              :to="{ name: 'characters' }"
              class="flex w-full items-center gap-2.5 text-left"
              :class="collapsed ? 'justify-center py-2' : 'parchment-sheet min-h-[62px] rounded-xl border border-paper-edge bg-parchment p-2.5'"
              :aria-label="collapsed ? `Seated as ${displayName}` : undefined"
            >
              <PlayerAvatar :class="collapsed ? 'size-11' : 'size-10'" />
              <span v-if="!collapsed" class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold">{{ displayName }}</span>
                <span class="block text-sm text-paper-muted">{{ roleLabel }}</span>
              </span>
            </RouterLink>
          </Tooltip>
        </div>
      </div>
    </div>
  </aside>
</template>
