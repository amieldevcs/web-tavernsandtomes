<script setup lang="ts">
import {
  faAnglesLeft,
  faAnglesRight,
  faBars,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { useMediaQuery } from '@vueuse/core'
import Tooltip from '../common/Tooltip.vue'
import { useUiStore } from '@/stores/ui'
import { usePlayerIdentity } from '@/composables/usePlayerIdentity'
import PlayerAvatar from '../common/PlayerAvatar.vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, watch } from 'vue'
import { useCampaignStore } from '@/stores/campaign.ts'
import Separator from '../elements/Separator.vue'
import { useAuthStore } from '@/stores/auth.ts'
import SidebarNav from '../common/SidebarNav.vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useSessionDraftStore } from '@/stores/sessionDraft'

type SidebarLink = {
  label: string
  to?: string
  activeBase?: string // highlight the link anywhere under this path (defaults to `to`)
  icon?: string
  color: string
}

type SidebarSection = { title: string; links: SidebarLink[] }

const sidebarIcons = import.meta.glob<string>('/src/assets/icons/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
})

const auth = useAuthStore()
const campaignStore = useCampaignStore()
const sessionDraft = useSessionDraftStore()
const router = useRouter()
const ui = useUiStore()

// On phones the menu lies over the page: close it once a link was followed.
const route = useRoute()
watch(() => route.fullPath, () => { ui.sidebarOpen = false })

// Collapsing is a desktop thing: on phones the sidebar is a slide-over menu and always
// shows its labels. md = 768px, the same breakpoint the layout uses.
const isDesktop = useMediaQuery('(min-width: 768px)')
const collapsed = computed(() => ui.sidebarCollapsed && isDesktop.value)

// Character name + picture once the character exists, the account otherwise.
const { displayName, roleLabel } = usePlayerIdentity()

// While a session is being played (created from the New Session form and not finished yet),
// "Game Sessions" jumps straight back into it instead of the list. Only for the campaign it
// belongs to: after switching campaign, the link goes to that campaign's list again.
// Finish Session clears the draft, which turns the link back into the list.
const gameSessionsLink = computed(() => {
  const draft = sessionDraft.draft
  if (draft && draft.campaignId === campaignStore.current?.campaign_id) {
    return router.resolve({ name: 'game-session', params: { id: draft.sessionId } }).fullPath
  }
  return router.resolve({ name: 'game-sessions' }).fullPath
})

// computed() so the links re-evaluate when the campaign store changes.
// With no campaign yet, "Campaign" goes straight to the create form.
const navigationSections = computed<SidebarSection[]>(() => [
  {
    title: 'Tavern',
    links: [
      { label: 'Adventurer\'s Hall', to: '/', icon: 'sign-gold', color: 'purple' },
      {
        label: 'Campaign',
        to: campaignStore.hasCampaign ? '/campaign' : '/campaign/new',
        icon: 'lamp-gold',
        color: 'blue'
      },
      { label: 'Game Sessions', to: gameSessionsLink.value, activeBase: '/game-sessions', icon: 'ink-gold', color: 'orange' },
      // The 'characters' route itself redirects to character creation when there's no character,
      // so the link can always point here. activeBase keeps it lit on /characters/new too.
      {
        label: 'Characters',
        to: router.resolve({ name: 'characters' }).fullPath,
        activeBase: '/characters',
        icon: 'd20-gold',
        color: 'green'
      },
      { label: 'Inventory', to: router.resolve({ name: 'inventory' }).fullPath, icon: 'armor-gold', color: 'shine' },
      { label: 'Spells', to: router.resolve({ name: 'spells' }).fullPath, icon: 'spellbook-gold', color: 'cyan' },
    ],
  },
])
</script>

<template>
  <button
    type="button"
    class="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-3 text-sm font-medium text-ink shadow-lg md:hidden"
    :aria-expanded="ui.sidebarOpen"
    aria-controls="dashboard-sidebar"
    @click="ui.sidebarOpen = !ui.sidebarOpen"
  >
    <FontAwesomeIcon :icon="ui.sidebarOpen ? faXmark : faBars" class="h-5 w-5" aria-hidden="true" />
    <span>{{ ui.sidebarOpen ? 'Close menu' : 'Menu' }}</span>
  </button>

  <div
    v-if="ui.sidebarOpen"
    class="fixed inset-x-0 top-16 bottom-0 z-20 bg-black/60 md:hidden"
    aria-hidden="true"
    @click="ui.sidebarOpen = false"
  />

  <aside
    id="dashboard-sidebar"
    class="fixed top-0 bottom-0 left-0 z-30 border-r border-gold bg-element-base transition-[translate,width] duration-300 md:translate-x-0"
    :class="[ui.sidebarOpen ? 'translate-x-0' : '-translate-x-full', collapsed ? 'w-24' : 'w-72 md:w-[17vw]']"
    aria-label="Dashboard sidebar"
  >
    <!-- Collapse / expand: a small gold tab on the sidebar's right edge (desktop only). -->
    <Tooltip :text="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" placement="right" class="absolute top-28 -right-3.5 z-10 hidden md:block">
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

    <div class="m-3 h-[98vh] rounded-lg bg-leather/80">
      <div class="flex h-full flex-col overflow-x-hidden overflow-y-auto px-2 py-5">
        <RouterLink :to="{ name: 'home' }" class="flex flex-row flex-wrap items-center justify-center gap-2">
          <img
            src="@/assets/logos/tavernsandtomes-colored.png"
            class="block transition-[width,height] duration-300"
            :class="collapsed ? 'size-12' : 'size-18'"
            alt="Taverns&Tomes Logo"
          />
          <!-- Collapsed: just "T&T" under the logo. Expanded: full name + subtitle. -->
          <span v-if="collapsed" class="block w-full text-center font-tavern text-lg font-semibold text-cream">
            T<span class="font-playfair text-gold">&</span>T
          </span>
          <div v-else>
            <span class="block self-center font-tavern text-[22px] font-semibold whitespace-nowrap text-cream">Taverns<span class="font-playfair text-gold">&</span>Tomes</span>
            <span class="font-playfair font-bold text-gold">Campaign Dashboard</span>
          </div>
        </RouterLink>

        <section v-for="section in navigationSections" :key="section.title" class="mb-8">
          <Separator class="mx-auto" />

          <h3 class="ms-3 text-[13px] font-bold text-almond uppercase" :class="collapsed ? 'sr-only' : ''">{{ section.title }}</h3>

          <ul class="space-y-2 font-medium">
            <li v-for="item in section.links" :key="item.label">
              <SidebarNav
                :label="item.label"
                :to="item.to"
                :activeBase="item.activeBase"
                :icon="item.icon"
                :color="item.color"
                :collapsed="collapsed"
                :sidebarIcon="sidebarIcons[`/src/assets/icons/${item.icon}.png`]"
              />
            </li>
          </ul>

          <Separator class="mx-auto" />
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
