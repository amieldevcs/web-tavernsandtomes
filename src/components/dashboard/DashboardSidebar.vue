<script setup lang="ts">
import {
  faBars,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign.ts'
import Separator from '../elements/Separator.vue'
import { useAuthStore } from '@/stores/auth.ts'

type SidebarLink = {
  label: string
  to?: string
  icon?: string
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

// computed() so the links re-evaluate when the campaign store changes.
// With no campaign yet, "Campaign" goes straight to the create form.
const navigationSections = computed<SidebarSection[]>(() => [
  {
    title: 'Tavern',
    links: [
      { label: 'Adventurer\'s Hall', to: '/', icon: 'sign-gold' },
      {
        label: 'Campaign',
        to: campaignStore.hasCampaign ? '/campaign' : '/campaign/new',
        icon: 'lamp-gold',
      },
      { label: 'Game Sessions', to: '/game-sessions', icon: 'ink-gold' },
      { label: 'Characters', icon: 'd20-gold' }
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
    class="fixed top-0 bottom-0 left-0 z-30 w-[15vw] border-r border-gold bg-element-base transition-transform duration-300 md:translate-x-0"
    :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
    aria-label="Dashboard sidebar"
  >
    <div class="m-3 bg-leather/80 h-[98vh] rounded-lg">
      <div class="flex h-full flex-col overflow-y-auto px-2 py-5">
        <a href="/" class="flex items-center space-x-3 rtl:space-x-reverse flex-col mb-5">
          <img src="@/assets/logos/tavernsandtomes-colored.png" class="size-35 mx-auto block" alt="Taverns&Tomes Logo" />
          <div class="block mt-[-10px]">
            <span class="font-tavern md:text-gold self-center text-[25px] font-semibold whitespace-nowrap">Taverns&Tomes</span>
          </div>
        </a>

        <section v-for="section in navigationSections" :key="section.title" class="mb-8">

        <Separator />

        <ul class="space-y-2 font-medium">
          <li v-for="item in section.links" :key="item.label">
            <component
              :is="item.to ? RouterLink : 'a'"
              v-bind="item.to ? { to: item.to } : { href: '#' }"
              class="flex items-center rounded-lg px-3 py-2.5"
              :aria-disabled="item.to ? undefined : 'true'"
              :title="item.to ? undefined : `${item.label} is coming soon`"
              @click="isOpen = false"
            >
              <img
                v-if="item.icon"
                :src="sidebarIcons[`/src/assets/icons/${item.icon}.png`]"
                alt=""
                class="h-8 w-8 shrink-0 object-contain"
                aria-hidden="true"
              />
              <span class="ms-3 text-light" :class="item.to ? 'text-light' : 'text-stone/60' ">{{ item.label }}</span>
            </component>
          </li>
        </ul>

        <Separator />

        
        
      </section>

      <div v-if="auth.user" class="mt-auto">
          <p class="mb-2 px-2 text-xs font-bold tracking-[.21em] text-muted uppercase">Seated as</p>
          <button type="button" class="bg-parchment parchment-sheet rounded-xl border border-paper-edge flex min-h-[62px] w-full items-center gap-2.5 p-2.5 text-left"">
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
