<script setup lang="ts">
import { faCrow } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
</script>
<template>
    <button class="p-1 rounded-base border border-timber" id="">
        <div class="bg-timber rounded-base p-1">
            <FontAwesomeIcon :icon="faCrow" class=""/>
        </div>
    </button>
</template>