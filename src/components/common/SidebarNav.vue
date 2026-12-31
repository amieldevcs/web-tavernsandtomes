<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import Tooltip from './Tooltip.vue'

const route = useRoute();
const isOpen = ref(false)
const props = defineProps<{
    label: string
    to?: string
    // Highlight the link anywhere under this path, e.g. the Game Sessions link points at the
    // running session but should stay lit on the whole /game-sessions section. Defaults to `to`.
    activeBase?: string
    icon?: string
    sidebarIcon?: string
    color?: string
    // Icon-only mode (collapsed sidebar): the label becomes a tooltip.
    collapsed?: boolean
    // Tablets: the label is small and below the icon.
    stacked?: boolean
}>();

// Active on the link's own page AND the pages under it, so "Game Sessions" stays lit on
// /game-sessions/new and /game-sessions/:id. "/" only matches itself (everything starts with "/").
const isActive = computed(() => {
    const base = props.activeBase ?? props.to
    if (!base) return false
    if (base === '/') return route.path === '/'
    return route.path === base || route.path.startsWith(`${base}/`)
})
</script>

<template>
    <Tooltip :text="label" placement="right" :disabled="!collapsed" class="block">
    <component
        :is="to ? RouterLink : 'a'"
        v-bind="to ? { to: to } : { href: '#' }"
        class="
            flex items-center 
            rounded
            px-3 py-2.5 my-3
            link-arcane bg-transparent overflow-hidden
            hover:bg-leather"
        :class="[`arcane-${color}`, isActive ? 'is-active' : '', collapsed ? 'justify-center' : '', stacked ? 'is-stacked' : '']"
        :aria-current="isActive ? 'page' : undefined"
        :aria-disabled="to ? undefined : 'true'"
        :title="to ? undefined : `${label} is coming soon`"
        @click="isOpen = false"
    >
        <span v-if="icon" class="nav-icon shrink-0">
            <img
                :src="sidebarIcon"
                alt=""
                class="h-7 w-7 object-contain"
                aria-hidden="true"
            />
        </span>

        <!-- sr-only (not v-if) when collapsed, so screen readers still read the link's name. -->
        <span class="link-label ms-5 text-light" :class="[to ? 'text-light' : 'text-stone/60', collapsed ? 'sr-only' : 'min-w-0 leading-tight']">
            {{ label }}
        </span>
    </component>
    </Tooltip>
</template>
<style>

.link-arcane {
    transition: all 0.3s;
    border: 1px solid transparent;
    box-sizing: border-box;
}

.link-arcane span {

}

/* hover states */
.link-arcane:hover {

}
.link-arcane:hover span {
    text-shadow:
        0 0 2px var(--arcane-color),
        0 0 5px var(--arcane-color),
        0 0 15px var(--arcane-color);
}

/* active state */
.link-arcane.is-active {
    background-color: var(--color-leather);
} 

.link-arcane.is-active span {
    text-shadow:
        0 0 10px var(--arcane-color),
        0 0 15px var(--arcane-color),
        0 0 35px var(--arcane-color),
        0 0 55px var(--arcane-color);
}

/* Tablets: the icon with the name below it. */
.link-arcane.is-stacked {
    flex-direction: column;
    justify-content: center;
    gap: 0.6rem;
    margin-block: 0;
    padding: 0.6rem 0.125rem 0.4rem;
}
.link-arcane.is-stacked .link-label {
    margin: 0;
    font-size: 0.6875rem;
    line-height: 1.1;
    text-align: center;
}

/* icon */

/* Icon wrapper */
.nav-icon {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    isolation: isolate;
}

/* Gold diamond */
.nav-icon::before {
    content: '';
    position: absolute;
    width: 25px;
    height: 25px;
    border: 1px solid var(--color-dark-gold);
    /* border-radius: 2px; */
    background: rgba(200, 155, 53, 0.08);
    transform: rotate(45deg);
    z-index: -1;
    transition: all 0.3s ease;
}

.nav-icon::after {
    content: '';
    position: absolute;
    width: 35px;
    height: 35px;
    border: 1px solid var(--color-dark-gold);
    border-radius: 2px;
    background: rgba(81, 216, 254, 0.12);
    transform: rotate(45deg);
    z-index: -1;
    transition: all 0.3s ease;
}

/* Existing icon */
.nav-icon img {
    position: relative;
    z-index: 1;
}

/* Magical hover */
.link-arcane:hover .nav-icon::after,
.link-arcane.is-active .nav-icon::after {
    border-color: var(--arcane-color);
    animation: neon-pulse-large 1s ease-in-out infinite alternate;

    /* box-shadow:
        0 0 3px var(--arcane-color),
        0 0 5px var(--arcane-color),
        0 0 20px var(--arcane-color),
        0 0 35px rgba(var(--arcane-rgb), 0.5); */
}
</style>