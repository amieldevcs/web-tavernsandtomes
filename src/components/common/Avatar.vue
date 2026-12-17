<script setup lang="ts">
import { useAttrs } from 'vue';
interface Props {
    width: string
    ring?: string
};

const attrs = useAttrs()


</script>
<template>
    <img 
        v-if="attrs.src"
        class="w-10 h-10 rounded-full"
        :class="[]">

    <div v-else class="relative w-10 h-10 overflow-hidden bg-neutral-secondary-medium rounded-full">
        <svg class="absolute w-12 h-12 text-body-subtle -left-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>
    </div>
</template>
<style scoped>

</style>