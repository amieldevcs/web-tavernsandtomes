
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import type { PropType } from 'vue'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

import RpgIcon from './RpgIcon.vue';
import LoadingSpinner from './LoadingSpinner.vue'
import { ARCANE_COLORS, INTENTS, resolveArcaneColor, type ArcaneColor, type Intent } from '@/lib/intent'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const props = defineProps({
    label: {
        type: String,
        default: 'New Button'
    },
    // A path string or a named route object ({ name: 'game-session', params: {...} }).
    to: {
        type: [String, Object] as PropType<RouteLocationRaw>,
        required: false
    },
    type: {
        type: String,
        default: 'button'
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
    // The "currently selected" look (same as hover, but it stays), e.g. the open quick log.
    // Pair it with aria-pressed on toggle buttons so screen readers hear the state too.
    active: {
        type: Boolean,
        default: false
    },
    // Busy: a turning ring takes the icon's place. Pair it with :disabled, so it can't be pressed twice.
    loading: {
        type: Boolean,
        default: false
    },
    // On phones only the icon; the label is still read out. Needs an icon.
    phoneIcon: {
        type: Boolean,
        default: false
    },
    // 'sm' = compact version for toolbars.
    size: {
        type: String,
        default: 'md',
        validator: (value: string) => ['md', 'sm'].includes(value)
    }
})

const emit = defineEmits(['click'])

const letters = computed(() => Array.from(props.label))

const arcaneClass = computed(() => [
    `arcane-${resolveArcaneColor(props.intent, props.tone, props.arcaneColor)}`,
    // label="" = icon-only button (pass aria-label so screen readers still get a name)
    { 'is-active': props.active, 'is-sm': props.size === 'sm', 'glyph-icon-only': !props.label, 'is-phone-icon': props.phoneIcon && !!props.icon },
])
</script>

<template>
    <component
        :is="to ? RouterLink : 'button'"
        v-bind="to ? {to: to} : ''" 
        :type="type"
        :class="['glyph-button', ...arcaneClass]"
        :aria-busy="loading || undefined"
        @click="emit('click', $event)"
    >
        <!-- Floating Icon -->
        <div class="glyph-icon" v-if="icon || loading">
            <LoadingSpinner v-if="loading" class="relative z-5 text-cream" />

            <!-- RPG / Game Icons -->
            <RpgIcon
                v-else-if="iconType === 'rpg'"
                :name="icon as string"
                class="block relative z-5 text-[40px] me-3 text-cream leading-0"
            />

                <!-- Font Awesome -->
            <FontAwesomeIcon
                v-else-if="iconType === 'fontawesome'"
                :icon="icon as IconDefinition"
                class="block relative z-5 text-[20px] me-3 text-cream leading-0"
            />

            <!-- Material Design / Vue Component -->
            <component
                v-else-if="iconType === 'material'"
                :is="icon"
                class="block relative z-5 text-[45px] me-3 text-cream leading-0"
            />

        </div>

        <!-- Animated Text -->
        <span v-if="label" class="glyph-button-text">
            <span
                v-for="(letter, index) in letters"
                :key="index"
                class="glyph-letter"
                :style="{ '--letter-index': index }"
            >
                {{ letter === ' ' ? '\u00A0' : letter }}
            </span>
        </span>
    </component>
</template>

<style scoped>
.glyph-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;

    padding: 5px 16px 5px 16px;    

    background: var(--color-stone);
    color: var(--color-cream);

    border: 2px solid var(--color-stone);

    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.02em;
    overflow: hidden;

    cursor: pointer;
    isolation: isolate;

    transition: all 0.3s;
}

.glyph-icon {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    isolation: isolate;
    width: 40px;
    margin-right: 10px;

    transition: all 0.3s;
}

/* Icon-only: no text beside the icon, so drop the gaps meant to separate them */
.glyph-icon-only .glyph-icon {
    margin-right: 0;
}
.glyph-icon-only .glyph-icon > * {
    margin-inline-end: 0;
}

/* Floating Icon */

.glyph-icon::before,
.glyph-icon::after {
    content: '';
    border: 3px solid var(--color-gold);
    transform:  rotate(45deg);
    z-index: -1;

    position: absolute;

    transition: all 0.35s,
}

.glyph-icon::before {
    height: 24px;
    width: 24px;
    left: -10px;
    border: 2px solid #C2C2C2;
    z-index: 2;
    transition: all 0.35s
}

.glyph-icon::after {
    height: 36px;
    width: 36px;
    left: 5px;
    border: 1px solid #C2C2C2;
    z-index: 1;
    transition: all 0.35s ease
}

/* Universal icon sizing */
.glyph-icon :deep(svg),
.glyph-icon :deep(i) {
    width: 30px;
    height: 30px;
    font-size: 30px;
    transition: transform 0.35s ease;
}

/* Text */
.glyph-button-text {
    position: relative;
    display: inline-flex;
    white-space: pre;
    z-index: 1;
}

.glyph-letter {
    display: inline-block;
    transition:
        color 0.15s ease,
        text-shadow 0.15s ease;
}

/* Button Hover (and the active state, which keeps the hover look) */
.glyph-button.is-active {
    border-color: var(--arcane-color);
}
.glyph-button.is-active,
.glyph-button:hover:not(:disabled) {
    box-shadow:
        0 0 3px var(--arcane-color),
        0 0 5px var(--arcane-color),
        0 0 10px rgba(var(--arcane-rgb), 0.8),
        0 0 55px rgba(var(--arcane-rgb), 0.2);
}

/* Icon activates first */
.glyph-button.is-active .glyph-icon::before,
.glyph-button:hover:not(:disabled) .glyph-icon::before {
    border-color: var(--color-gold);
    left: 0px;
    height: 30px;
    width: 30px;
    transform: rotate(90deg);
}
.glyph-button.is-active .glyph-icon::after,
.glyph-button:hover:not(:disabled) .glyph-icon::after {
    border-color: var(--color-gold);
    left: 0px;
    transform: rotate(130deg);
    height: 30px;
    width: 30px;
    box-shadow:
        0 0 8px rgba(var(--arcane-rgb), 0.8),
        0 0 16px rgba(var(--arcane-rgb), 0.5);
}

/* Progressive text activation */
.glyph-button.is-active .glyph-letter,
.glyph-button:hover:not(:disabled) .glyph-letter {
    color: var(--arcane-color);

    text-shadow:
        0 0 2px var(--arcane-color),
        0 0 3px var(--arcane-color),
        0 0 40px var(--arcane-color);

    transition-delay: calc(var(--letter-index) * 25ms);
}

/* Disabled (e.g. a submit button while saving): dimmed, and no hover glow, so it
   doesn't look clickable. :not(:disabled) is used below for the same reason. */
.glyph-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

/* Busy: not dimmed, and only the turning ring, so it's clear that something is happening. */
.glyph-button[aria-busy] {
    opacity: 1;
    cursor: wait;
}
.glyph-button[aria-busy] .glyph-icon::before,
.glyph-button[aria-busy] .glyph-icon::after {
    opacity: 0;
}

/* Small version */
.glyph-button.is-sm {
    padding: 3px 10px;
    font-size: 12px;
    border-width: 1px;
}
.glyph-button.is-sm .glyph-icon {
    width: 24px;
    margin-right: 6px;
}
.glyph-button.is-sm .glyph-icon::before {
    height: 14px;
    width: 14px;
    left: -4px;
}
.glyph-button.is-sm .glyph-icon::after {
    height: 22px;
    width: 22px;
    left: 2px;
}
.glyph-button.is-sm.is-active .glyph-icon::before,
.glyph-button.is-sm:hover:not(:disabled) .glyph-icon::before,
.glyph-button.is-sm.is-active .glyph-icon::after,
.glyph-button.is-sm:hover:not(:disabled) .glyph-icon::after {
    left: 0px;
    height: 20px;
    width: 20px;
}
.glyph-button.is-sm .glyph-icon :deep(svg),
.glyph-button.is-sm .glyph-icon :deep(i) {
    width: 16px;
    height: 16px;
    font-size: 16px;
    margin-right: 0;
}

/* Phones: only the icon. The label is hidden from view, not from screen readers. */
@media (max-width: 743.98px) {
    .glyph-button.is-phone-icon {
        min-width: 44px;
        min-height: 40px;
        padding-inline: 8px;
    }
    /* Always icon only: tall enough to tap. */
    .glyph-button.glyph-icon-only {
        min-height: 40px;
    }
    .glyph-button.is-phone-icon .glyph-icon {
        margin-right: 0;
    }
    .glyph-button.is-phone-icon .glyph-icon > * {
        margin-inline-end: 0;
    }
    .glyph-button.is-phone-icon .glyph-button-text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
}

/* Keyboard accessibility */
.glyph-button:focus-visible {
    outline: 2px solid var(--color-gold);
    outline-offset: 5px;
}

.glyph-button:focus-visible .glyph-letter {
    color: var(--arcane-color);
    text-shadow:
        0 0 3px rgba(var(--arcane-rgb), 0.8),
        0 0 8px rgba(var(--arcane-rgb), 0.5);
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
    .glyph-button,
    .glyph-icon,
    .glyph-icon :deep(svg),
    .glyph-icon :deep(i),
    .glyph-letter {
        animation: none !important;
        transition: none !important;
    }
}
</style>
