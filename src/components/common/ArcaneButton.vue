<script setup lang="ts">

import { ref, computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'

import RpgIcon from './RpgIcon.vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'


const route = useRoute()

const props = defineProps({
    label: {
        type: String,
        required: true,
        default: "Action"
    },
    to: {
        type: String,
        required: false
    },
    iconType: {
        type: String,
        default: 'rpg',
        validator: (value: string) => [
            'rpg',
            'fontawesome',
            'material'
        ].includes(value)
    },
    icon: {
        type: [String, Object, Function],
        required: false
    },
    arcaneColor: {
        type: String,
        default: 'blue',
        validator: (value: string) => [
            'pearl',
            'cyan',
            'red',
            'blue',
            'orange',
            'black',
            'purple'
        ].includes(value)
    }
})

const arcaneClass = computed( () => `arcane-${props.arcaneColor}` )


</script>
<template>
    <component
        :is="to ? RouterLink : 'button' "
        v-bind="to ? {to: to}: ''"
        class="
            flex items-center 
            rounded cursor-pointer
            w-auto
            px-3 py-2.5
            bg-transparent overflow-hidden arcane-button
            border border-transparent"
        :class="arcaneClass"
    >

        <div 
            class="arcane-button-icon relative flex items-center justify-center me-1"
            v-if="icon">

            <div class="arcane-button-icon-before"></div>
            <div class="arcane-button-icon-after"></div>
            
            <!-- RPG / Game Icons -->
            <RpgIcon
                v-if="iconType === 'rpg'"
                :name="icon as string"
                class="rotate-[25deg] block relative z-5 text-[40px] me-3 text-cream leading-0"
            />

                <!-- Font Awesome -->
            <FontAwesomeIcon
                v-else-if="iconType === 'fontawesome'"
                :icon="icon"
                class="block relative z-5 text-[20px] me-3 text-cream leading-0"
            />

            <!-- Material Design / Vue Component -->
            <component
                v-else-if="iconType === 'material'"
                :is="icon"
                class="block relative z-5 text-[45px] me-3 text-cream leading-0"
            />
        </div>

        <span class="arcane-button-label text-light">
            {{ label }}
        </span>

    </component>
</template>

<style>
.arcane-button {
    transition: all 0.3s;
    border: 1px solid var(--color-gold);
    background: var(--color-leather);
    max-height: 50px;
}

.arcane-button-icon {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    isolation: isolate;
    width: 40px;
}

.arcane-button-icon-before,
.arcane-button-icon-after {
    content: '';
    position: absolute;
    transform: rotate(45deg);
    border-radius: 50%;
    /* border-radius: 4px; */
}

.arcane-button-icon-before {
    height: 24px;
    width: 24px;
    left: 3px;
    border: 2px solid var(--color-leather);
    background-color: var(--color-leather);
    z-index: 2;
}

.arcane-button-icon-after {
    height: 30px;
    width: 30px;
    left: 0px;
    border: 1px solid var(--color-leather);
    background-color: var(--arcane-color);
    z-index: 1;
    box-shadow:
        0 0 1px var(--arcane-color),
        0 0 3px var(--arcane-color),
        0 0 5px var(--arcane-color),
        0 0 10px rgba(var(--arcane-rgb), 0.5);
}

/* HOVER */

.arcane-button:hover span {
    text-shadow:
        0 0 5px var(--arcane-color),
        0 0 10px var(--arcane-color),
        0 0 45px var(--arcane-color);
}

</style>