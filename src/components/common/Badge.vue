<script setup lang="ts">
import type { Component } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import RpgIcon from './RpgIcon.vue';
import type { IconProp } from '@fortawesome/fontawesome-svg-core'

interface Props {
    icon?: string | object | Component;
    iconType?: string;
    label?: string;
    color: string;
}

const props = defineProps<Props>();

</script>

<template>
<!-- Icons change depending on log -->
<!-- The border uses the same colour as the background (no fixed border colour), so they match. -->
<span class="px-2 py-1 border font-medium text-xs rounded w-auto text-white"
    :class="[`border-${color}`, `bg-${color}/40`]">
    
    <span v-if="icon" class="inline-block">
        <RpgIcon v-if="iconType === 'rpg'" :name="icon as string" class="inline-block me-1" />
        <FontAwesomeIcon v-else-if="iconType === 'fontawesome'" :icon="icon as IconProp" class="inline-block me-1"/> 
        <component v-else-if="iconType === 'material'" :is="icon" class="inline-block me-1" />
    </span>

    <span class="uppercase">{{ label }}</span>
</span>
</template>

<style>

</style>