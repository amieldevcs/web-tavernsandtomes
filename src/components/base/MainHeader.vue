<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import CampaignSwitcher from '../campaign/CampaignSwitcher.vue'
import Notifications from '../elements/Notifications.vue'

const auth = useAuthStore()
const router = useRouter()

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>
<template>
  <div>
    <nav class="bg-element-base/98 border-b border-gold fixed end-0 top-0 z-20 w-[83vw] border-b">
      
      <div class="mx-auto flex max-w-screen flex-wrap items-center justify-between px-5 py-4">
        
        <!-- <a href="/" class="flex items-center space-x-3 rtl:space-x-reverse">
          <span class="font-display md:text-gold self-center text-xl font-semibold whitespace-nowrap"></span>
        </a> -->
        <button
          data-collapse-toggle="navbar-default"
          type="button"
          class="text-body rounded-base hover:bg-neutral-secondary-soft hover:text-heading focus:ring-neutral-tertiary inline-flex h-10 w-10 items-center justify-center p-2 text-sm focus:ring-2 focus:outline-none md:hidden"
          aria-controls="navbar-default"  
          aria-expanded="false"
        >
          <span class="sr-only">Open main menu</span>
          <svg
            class="h-6 w-6"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke="currentColor"
              stroke-linecap="round"
              stroke-width="2"
              d="M5 7h14M5 12h14M5 17h14"
            />
          </svg>
        </button>

        <div class="campaign-switcher-container mx-3" id="campaign-switcher-container">
          <CampaignSwitcher />
        </div>


        <div class="search-bar relative order-last w-full sm:order-0 sm:ml-auto sm:2-[240px] lg:w-[285px] mx-3" id="search-bar">
          
          <label for="search" class="block mb-2.5 text-sm font-medium text-heading sr-only ">Search</label>
          <div class="relative">
              <div class="absolute inset-y-0 start-2 flex items-center pointer-events-none">
                  <svg class="w-4 h-4 text-body" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-width="2" d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"/></svg>
              </div>
              <input type="search" id="search" class="block w-full ps-10 py-2.5 px-0 text-heading bg-app-base/90 border-0 border-b-1 border-app-base appearance-none focus:outline-none focus:ring-0 focus:border-gold focus:placeholder:text-cream peer text-stone" placeholder="Search" required />
          </div>

        </div>
        <!-- end searchbar -->

        <!-- notifications start -->
        <div class="notifications-container mx-3" id="notification-container">
          <Notifications />
        </div>
        <!-- end notifications -->

        <div class="hidden w-full mx-3 md:block md:w-auto" id="navbar-default">
          <ul class="uppercase mt-4 flex flex-col border p-4 font-medium md:mt-0 md:flex-row md:space-x-8 md:border-0 md:p-0 rtl:space-x-reverse">
            <li v-if="auth.user" class="md:text-cream block px-3 py-2 text-white md:p-0">
              <span class="mr-3 normal-case">{{ auth.user.name }}</span>
              <button type="button" class="underline" @click="logout">Log out</button>
            </li>
          </ul>
        </div>
        <!-- end navbar-default -->
        
      </div>
      <!-- mx-auto -->

    </nav>
  </div>
</template>


<style scoped>

</style>