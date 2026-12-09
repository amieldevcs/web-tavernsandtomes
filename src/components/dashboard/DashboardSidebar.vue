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
    class="fixed top-0 bottom-0 left-0 z-30 w-[15vw] border-r border-timber bg-linear-to-b from-leather/90 to-leather/20 transition-transform duration-300 md:translate-x-0"
    :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
    aria-label="Dashboard sidebar"
  >
    <div class="m-3 bg-cedar/80 h-[98vh] rounded-lg">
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
              class="text-light flex items-center rounded-lg px-3 py-2.5"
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
              <span class="ms-3 text-gold">{{ item.label }}</span>
            </component>
          </li>
        </ul>
        
      </section>

      </div>
      <!-- end flex -->
    </div>
    <!-- end inner sidebar -->
</aside>
</template>
