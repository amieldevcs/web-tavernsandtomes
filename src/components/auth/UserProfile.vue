<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { initFlowbite } from 'flowbite'
import { onMounted, watch } from 'vue'

import { 
    faAddressBook,
    faUser,
    faGear,
    faDoorOpen
 } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import PlayerAvatar from '@/components/common/PlayerAvatar.vue'
import { usePlayerIdentity } from '@/composables/usePlayerIdentity'

const auth = useAuthStore()
// Character name + profile picture once a character exists in this campaign.
const { displayName, accountName, character } = usePlayerIdentity()
const router = useRouter()
const route = useRoute()

// The header stays when the page changes, and Flowbite only closes the menu on a click outside it.
type Popovers = { getInstance: (kind: 'Popover', id: string) => { hide: () => void } | undefined }
watch(() => route.fullPath, () => {
  (window as { FlowbiteInstances?: Popovers }).FlowbiteInstances?.getInstance('Popover', 'popover-user-tooltip')?.hide()
})

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}

onMounted( () => {
    initFlowbite();
});
</script>

<template>

    <button 
        type="button" 
        data-popover-target="popover-user-tooltip"
        data-popover-trigger="click"
        class="cursor-pointer rounded-full p-0.5 ring-2 ring-timber transition hover:ring-gold"
        :aria-label="`Account menu for ${displayName}`">
        <PlayerAvatar class="size-9" />
    </button>

    <div data-popover 
        id="popover-user-tooltip" 
        role="tooltip" 
        class="
            absolute z-10 invisible inline-block 
            text-sm text-light
            transition-opacity duration-300 
            bg-parchment parchment-sheet border border-transparent shadow-xs
            rounded-base opacity-0">

        <div class="p-3">
            
            <div class="mb-2 flex items-center gap-2 pb-2 border-b border-stone">
                <PlayerAvatar class="size-9" />
                <div class="min-w-0">
                    <span class="block truncate font-bold">{{ displayName }}</span>
                    <!-- Account name under the character's, so it's clear whose account this is. -->
                    <span v-if="character" class="block truncate text-xs text-paper-muted">{{ accountName }}</span>
                </div>
            </div>

            <ul>
                <li>
                    <span class="block w-full cursor-not-allowed px-1 py-2 opacity-50" aria-disabled="true" title="Coming soon">
                        <FontAwesomeIcon :icon="faUser" class="me-2"/><span>Profile</span>
                    </span>
                </li>
                <!-- Without a character in this campaign the route opens the creation form instead. -->
                <li>
                    <RouterLink :to="{ name: 'characters' }" class="py-2 px-1 rounded-sm hover:bg-timber block w-full">
                        <FontAwesomeIcon :icon="faAddressBook" class="me-2"/><span>Character Sheet</span>
                    </RouterLink>
                </li>
                <li>
                    <span class="block w-full cursor-not-allowed px-1 py-2 opacity-50" aria-disabled="true" title="Coming soon">
                        <FontAwesomeIcon :icon="faGear" class="me-2"/><span>Settings</span>
                    </span>
                </li>
                <li class="border-t border-stone mt-2 pt-2">
                    <button type="button" class="py-2 px-1 rounded-sm hover:bg-timber block w-full cursor-pointer flex flex-start items-center" @click="logout">
                        <FontAwesomeIcon :icon="faDoorOpen" class="me-2"/><span>Log out</span>
                    </button>
                </li>
            </ul>

        </div>
    </div>
    
</template>

<style scoped>

</style>