<script setup lang="ts">
import {
  faBars,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, ref } from 'vue'
import { useCampaignStore } from '@/stores/campaign.ts'
import Separator from '../elements/Separator.vue'
import { useAuthStore } from '@/stores/auth.ts'
import SidebarNav from '../common/SidebarNav.vue'
import { useRouter } from 'vue-router'
import { useSessionDraftStore } from '@/stores/sessionDraft'

type SidebarLink = {
  label: string
  to?: string
  activeBase?: string // highlight the link anywhere under this path (defaults to `to`)
  icon?: string
  color: string
}

type SidebarSection = { title: string; links: SidebarLink[] }

const isOpen = ref(false)
const sidebarIcons = import.meta.glob<string>('/src/assets/icons/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
})

const auth = useAuthStore()
const campaignStore = useCampaignStore()
const sessionDraft = useSessionDraftStore()
const router = useRouter()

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
      }
    ],
  },
])
</script>

<template>
  <button
    type="button"
    class="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-3 text-sm font-medium text-coal shadow-lg md:hidden"
    :aria-expanded="isOpen"
    aria-controls="dashboard-sidebar"
    @click="isOpen = !isOpen"
  >
    <FontAwesomeIcon :icon="isOpen ? faXmark : faBars" class="h-5 w-5" aria-hidden="true" />
    <span>{{ isOpen ? 'Close menu' : 'Menu' }}</span>
  </button>

  <div
    v-if="isOpen"
    class="fixed inset-x-0 top-16 bottom-0 z-20 bg-black/60 md:hidden"
    aria-hidden="true"
    @click="isOpen = false"
  />

  <aside
    id="dashboard-sidebar"
    class="fixed top-0 bottom-0 left-0 z-30 w-[17vw] border-r border-gold bg-element-base transition-transform duration-300 md:translate-x-0"
    :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
    aria-label="Dashboard sidebar"
  >
    <div class="m-3 bg-leather/80 h-[98vh] rounded-lg">
      <div class="flex h-full flex-col overflow-y-auto px-2 py-5 scrollbar-thin overflow-auto">
        <a href="/" class="flex items-center space-x-2 rtl:space-x-reverse flex-row flex-wrap items-center justify-center">
          <img src="@/assets/logos/tavernsandtomes-colored.png" class="size-18 block" alt="Taverns&Tomes Logo" />
          <div>
            <span class="font-tavern md:text-cream self-center text-[22px] font-semibold whitespace-nowrap block">Taverns<span class="font-playfair text-gold">&</span>Tomes</span>
            <span class="font-playfair text-gold font-bold">Campaign Dashboard</span>
          </div>
          
          
          <div class="basis-full w-full text-center">
            
          </div>
        </a>

        <section v-for="section in navigationSections" :key="section.title" class="mb-8">

        <Separator class="mx-auto"/>

        <h3 class="uppercase text-almond ms-3 font-bold text-[13px]">{{ section.title }}</h3>

        <ul class="space-y-2 font-medium">
          <li v-for="item in section.links" :key="item.label">
            <SidebarNav :label="item.label" :to="item.to" :activeBase="item.activeBase" :icon="item.icon" :color="item.color" :sidebarIcon="sidebarIcons[`/src/assets/icons/${item.icon}.png`]" />
          </li>
        </ul>

        <Separator class="mx-auto"/>

        
        
      </section>

      <div v-if="auth.user" class="mt-auto">
          <p class="mb-2 px-2 text-xs font-bold tracking-[.21em] text-muted uppercase">Seated as</p>
          <button type="button" class="bg-parchment parchment-sheet rounded-xl border border-paper-edge flex min-h-[62px] w-full items-center gap-2.5 p-2.5 text-left">
            <span class="grid size-8 shrink-0 place-items-center rounded-full border border-[#ab7845] bg-[radial-gradient(circle_at_30%_20%,#805235,#352119)] font-playfair text-sm font-bold text-[#ffe0ab]">
              AM
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold">{{ auth.user.name }}</span>
              <span class="block text-sm text-paper-muted">Player</span>
            </span>
          </button>
        </div>

      </div>
      <!-- end flex -->
    </div>
    <!-- end inner sidebar -->
</aside>
</template>
