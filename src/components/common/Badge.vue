<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import RpgIcon from './RpgIcon.vue';

interface Props {
    icon?: string | object | Function;
    iconType?: string;
    label?: string;
    color: string;
}

const props = defineProps<Props>();

</script>

<template>
<!-- Icons change depending on log -->
<span class="px-2 py-1 border border-purple font-medium text-xs rounded w-auto text-white"
    :class="[`border-${color}`, `bg-${color}/40`]">
    
    <span class="inline-block">
        <RpgIcon v-if="iconType === 'rpg'" :name="icon" class="inline-block me-1" />
        <FontAwesomeIcon v-else-if="iconType === 'fontawesome'" :icon="icon" class="inline-block me-1"/> 
        <component v-else-if="iconType === 'material'" :is="icon" class="inline-block me-1" />
    </span>

    <span class="uppercase">{{ label }}</span>
</span>
</template>

<style>

</style>