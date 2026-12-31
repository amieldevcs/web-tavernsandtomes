<script setup lang="ts">
import { ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import CampaignSwitcher from '../campaign/CampaignSwitcher.vue'
import Notifications from '../elements/Notifications.vue'
import UserProfile from '../auth/UserProfile.vue';
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const header = ref<HTMLElement | null>(null)
const { height } = useElementSize(header, undefined, { box: 'border-box' })
watch(height, (h) => { if (h) ui.headerHeight = h })

</script>
<template>
  <div>
    <nav
      id="main-header"
      ref="header"
      class="bg-element-base/98 border-b border-gold fixed end-0 top-0 start-0 z-20 transition-[inset,translate] duration-300"
      :class="[ui.headerOffsetClass, { 'max-md:-translate-y-full': ui.barsHidden }]"
      @focusin="ui.barsHidden = false"
    >
      
      <div class="mx-auto flex max-w-screen items-center justify-between px-3 py-2 md:px-5 md:py-4 xl:flex-wrap">
        
        <!-- <a href="/" class="flex items-center space-x-3 rtl:space-x-reverse">
          <span class="font-display md:text-gold self-center text-xl font-semibold whitespace-nowrap"></span>
        </a> -->
        <div class="campaign-switcher-container min-w-0 max-xl:me-auto" id="campaign-switcher-container">
          <CampaignSwitcher />
        </div>


        <div class="search-bar relative mx-3 ml-auto hidden w-[285px] xl:block" id="search-bar">
          
          <label for="search" class="block mb-2.5 text-sm font-medium text-heading sr-only ">Search</label>
          <div class="relative">
              <div class="absolute inset-y-0 start-2 flex items-center pointer-events-none">
                  <svg class="w-4 h-4 text-body" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-width="2" d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"/></svg>
              </div>
              <input type="search" id="search" class="disabled:cursor-not-allowed disabled:opacity-60 block w-full ps-10 py-2.5 px-0 text-heading bg-app-base/90 border-0 border-b-1 border-app-base appearance-none focus:outline-none focus:ring-0 focus:border-gold focus:placeholder:text-cream peer text-stone" placeholder="Search (coming soon)" title="Search is coming soon" disabled />
          </div>

        </div>
        <!-- end searchbar -->

        <!-- notifications start -->
        <div class="notifications-container mx-2" id="notification-container">
          <Notifications />
        </div>
        <!-- end notifications -->

        <div class="user-profile-container" id="user-profile-container">
          <UserProfile />
        </div>
        
      </div>
      <!-- mx-auto -->

    </nav>
  </div>
</template>


<style scoped>

</style>