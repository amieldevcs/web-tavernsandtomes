<script setup lang="ts">
import { faCrow } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { initFlowbite } from 'flowbite'
import { onMounted } from 'vue'

onMounted( () => {
    initFlowbite();
});

</script>
<template>
    <button
        data-popover-target="popover-notifications"
        class="p-1 rounded-full border border-timber cursor-pointer" 
        id="app-notifications">
        
        <div class="bg-timber rounded-full px-2 py-1">
            <FontAwesomeIcon :icon="faCrow" class=""/>
        </div>

    </button>

    <div data-popover 
        id="popover-notifications" 
        role="tooltip" 
        class="
            absolute z-10 invisible inline-block 
            text-sm text-light
            transition-opacity duration-300 
            bg-charcoal border border-transparent 
            rounded-base opacity-0">

        <div class="p-3">
            <span>Notifications</span>
        </div>
    </div>


</template>