<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useRouter, RouterLink } from 'vue-router'
import { initFlowbite } from 'flowbite'
import { onMounted } from 'vue'

import { 
    faAddressBook,
    faUser,
    faGear,
    faDoorOpen
 } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const auth = useAuthStore()
const router = useRouter()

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
        class="p-1 rounded-full border border-timber cursor-pointer ring-2">
        <div class="bg-timber rounded-full p-1">
            <span>DU</span>
        </div>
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
            
            <div class="mb-2 pb-2 border-b border-stone">
                <span class="font-bold">{{ auth.user?.name }}</span>
            </div>

            <ul>
                <li>
                    <RouterLink to="/" class="py-2 px-1 rounded-sm hover:bg-timber block w-full">
                        <FontAwesomeIcon :icon="faUser" class="me-2"/><span>Profile</span>
                    </RouterLink>
                </li>
                <li>
                    <RouterLink to="/" class="py-2 px-1 rounded-sm hover:bg-timber block w-full">
                        <FontAwesomeIcon :icon="faAddressBook" class="me-2"/><span>Character Sheet</span>
                    </RouterLink>
                </li>
                <li>
                    <RouterLink to="/" class="py-2 px-1 rounded-sm hover:bg-timber block w-full">
                        <FontAwesomeIcon :icon="faGear" class="me-2"/><span>Settings</span>
                    </RouterLink>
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