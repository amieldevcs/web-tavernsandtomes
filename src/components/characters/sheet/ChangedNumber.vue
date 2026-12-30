<script setup lang="ts">
import { computed } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowDown, faArrowUp } from '@fortawesome/free-solid-svg-icons'

// A number on the sheet that magic items may have changed: green with an arrow up, or red with an
// arrow down. Both are dark enough to read on parchment, which the theme's own green and red aren't.
const props = defineProps<{
    text: string | number // as shown: "+6"
    now: number
    own: number // without magic items
}>()

const change = computed(() => {
    if (props.now === props.own) return null
    return props.now > props.own
        ? { icon: faArrowUp, color: '#1F7A3A', text: `raised from ${props.own} by magic items` }
        : { icon: faArrowDown, color: '#B3261E', text: `lowered from ${props.own} by magic items` }
})
</script>

<template>
    <span class="relative inline-block" :style="{ color: change?.color }">
        {{ text }}
        <!-- Beside the number without moving it, so the numbers stay lined up. -->
        <template v-if="change">
            <FontAwesomeIcon
                :icon="change.icon" class="absolute top-1/2 left-full ms-0.5 -translate-y-1/2 text-[8px]" aria-hidden="true"
            />
            <span class="sr-only">{{ change.text }}</span>
        </template>
    </span>
</template>
