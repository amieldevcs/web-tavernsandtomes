<script setup lang="ts">

import { ref, computed } from 'vue'
import { useRoute, RouterLink, type RouteLocationRaw } from 'vue-router'
import type { PropType } from 'vue'

import RpgIcon from './RpgIcon.vue';
import { ARCANE_COLORS, INTENTS, resolveArcaneColor, type ArcaneColor, type Intent } from '@/lib/intent'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'


const route = useRoute()

const props = defineProps({
    label: {
        type: String,
        required: true,
        default: "Action"
    },
    // A path string or a named route object ({ name: 'game-session', params: {...} }).
    to: {
        type: [String, Object] as PropType<RouteLocationRaw>,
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
    // What the action MEANS; picks the glow from main.css's semantic colours:
    //   success (shine, blue) · secondary (green, purple, cyan) · warning (orange, crimson) · danger (red, lime)
    intent: {
        type: String as PropType<Intent>,
        default: 'success',
        validator: (value: string) => (INTENTS as string[]).includes(value)
    },
    // One of the intent's tones (default: its first). A tone from another intent is ignored.
    tone: {
        type: String,
        required: false
    },
    // Explicit glow colour. Only for CATEGORY colours (e.g. one colour per quick-log kind),
    // where the colour identifies a thing rather than saying good/bad. Prefer intent + tone.
    arcaneColor: {
        type: String as PropType<ArcaneColor>,
        required: false,
        validator: (value: string) => (ARCANE_COLORS as readonly string[]).includes(value)
    },
    // The "currently selected" look, e.g. the quick-log type that is open right now.
    // Pair it with aria-pressed on toggle buttons so screen readers hear the state too.
    active: {
        type: Boolean,
        default: false
    },
    // 'sm' = compact version for toolbars (smaller padding, orb and icon).
    size: {
        type: String,
        default: 'md',
        validator: (value: string) => ['md', 'sm'].includes(value)
    }
})

const arcaneClass = computed( () => [
    `arcane-${resolveArcaneColor(props.intent, props.tone, props.arcaneColor)}`,
    { 'is-active': props.active, 'is-sm': props.size === 'sm' },
] )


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
                class="block relative z-5 text-[40px] me-3 text-cream leading-0"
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

/* ACTIVE: the border takes the arcane colour and the circle + label glow harder */

.arcane-button.is-active {
    border-color: var(--arcane-color);
    box-shadow:
        0 0 3px var(--arcane-color),
        0 0 10px rgba(var(--arcane-rgb), 0.45);
}

.arcane-button.is-active .arcane-button-icon-after {
    box-shadow:
        0 0 3px var(--arcane-color),
        0 0 6px var(--arcane-color),
        0 0 14px var(--arcane-color),
        0 0 28px rgba(var(--arcane-rgb), 0.8);
}

.arcane-button.is-active span {
    text-shadow:
        0 0 5px var(--arcane-color),
        0 0 10px var(--arcane-color),
        0 0 45px var(--arcane-color);
}

.arcane-button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
}

/* SMALL: same look, less room. !important because the icon sizes are Tailwind classes
   on the icon elements themselves (text-[40px], me-3). */

.arcane-button.is-sm {
    padding: 4px 10px;
    max-height: 34px;
    font-size: 13px;
}

.arcane-button.is-sm .arcane-button-icon {
    width: 26px;
}

.arcane-button.is-sm .arcane-button-icon-before {
    height: 15px;
    width: 15px;
    left: 3px;
}

.arcane-button.is-sm .arcane-button-icon-after {
    height: 20px;
    width: 20px;
    left: 0px;
}

.arcane-button.is-sm .arcane-button-icon > :not(div) {
    font-size: 16px !important;
    width: 14px;
    margin-right: 6px !important;
}

/* HOVER */

.arcane-button:hover span {
    text-shadow:
        0 0 5px var(--arcane-color),
        0 0 10px var(--arcane-color),
        0 0 45px var(--arcane-color);
}

</style>