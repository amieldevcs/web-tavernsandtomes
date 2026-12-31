<script setup lang="ts">

import { computed } from 'vue'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import type { PropType } from 'vue'

import RpgIcon from './RpgIcon.vue';
import LoadingSpinner from './LoadingSpinner.vue'
import { ARCANE_COLORS, INTENTS, resolveArcaneColor, type ArcaneColor, type Intent } from '@/lib/intent'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'


const props = defineProps({
    // '' = icon only (pass aria-label, so screen readers still get a name).
    label: {
        type: String,
        default: 'Action'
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
    // 'sm' = compact version for toolbars (smaller padding, orb and icon).
    size: {
        type: String,
        default: 'md',
        validator: (value: string) => ['md', 'sm'].includes(value)
    }
})

const arcaneClass = computed( () => [
    `arcane-${resolveArcaneColor(props.intent, props.tone, props.arcaneColor)}`,
    { 'is-active': props.active, 'is-sm': props.size === 'sm', 'is-icon-only': !props.label, 'is-phone-icon': props.phoneIcon && !!props.icon },
] )


</script>
<template>
    <component
        :is="to ? RouterLink : 'button' "
        v-bind="to ? { to } : { type: 'button' }"
        class="arcane-button"
        :class="arcaneClass"
        :aria-busy="loading || undefined"
    >
        <!-- The icon between two diamonds, like GlyphButton. -->
        <span v-if="icon || $slots.icon || loading" class="arcane-button-icon" aria-hidden="true">
            <!-- #icon = something else in the diamond, e.g. a character's picture -->
            <LoadingSpinner v-if="loading" />
            <slot v-else-if="$slots.icon" name="icon" />
            <RpgIcon v-else-if="iconType === 'rpg'" :name="icon as string" />
            <FontAwesomeIcon v-else-if="iconType === 'fontawesome'" :icon="icon as IconDefinition" />
            <component :is="icon" v-else-if="iconType === 'material'" />
        </span>

        <span v-if="label" class="arcane-button-label">{{ label }}</span>
    </component>
</template>

<style>
/* Dark leather with the arcane colour fading in from the left: the same look as the rows of the
   inventory (.item-leather in main.css). */
.arcane-button {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    max-height: 50px;
    padding: 10px 18px 10px 14px;
    border: 1px solid color-mix(in srgb, var(--arcane-color) 55%, var(--color-leather));
    border-radius: 4px;
    background:
        linear-gradient(90deg, color-mix(in srgb, var(--arcane-color) 38%, transparent), transparent 80%),
        linear-gradient(180deg, #2b1c12, #1e140d);
    color: var(--color-cream);
    cursor: pointer;
    transition: border-color 0.3s, box-shadow 0.3s;
}

.arcane-button-label {
    font-weight: 600;
    transition: text-shadow 0.3s;
}

/* Two diamonds: a small one to the left, a bigger one behind the icon. */
.arcane-button-icon {
    position: relative;
    display: inline-grid;
    width: 28px;
    height: 28px;
    flex: none;
    place-items: center;
    isolation: isolate;
    font-size: 20px;
    line-height: 1;
}
.arcane-button-icon > * {
    width: 1em;
    height: 1em;
    font-size: inherit;
    line-height: 1;
}
.arcane-button-icon::before,
.arcane-button-icon::after {
    content: '';
    position: absolute;
    z-index: -1;
    border: 1px solid var(--arcane-color);
    transform: rotate(45deg);
    transition: all 0.35s ease;
}
.arcane-button-icon::before {
    inset: 5px 11px 5px -1px;
    opacity: 0.6;
}
.arcane-button-icon::after {
    inset: 1px;
    background: color-mix(in srgb, var(--arcane-color) 22%, #1a110b);
    box-shadow: 0 0 8px color-mix(in srgb, var(--arcane-color) 45%, transparent);
}

/* HOVER and ACTIVE: the diamonds turn into a star, everything glows */
.arcane-button.is-active,
.arcane-button:hover:not(:disabled) {
    border-color: var(--arcane-color);
    box-shadow:
        0 0 4px var(--arcane-color),
        0 0 16px color-mix(in srgb, var(--arcane-color) 40%, transparent);
}
.arcane-button.is-active .arcane-button-label,
.arcane-button:hover:not(:disabled) .arcane-button-label {
    text-shadow:
        0 0 5px var(--arcane-color),
        0 0 14px var(--arcane-color);
}
.arcane-button.is-active .arcane-button-icon::before,
.arcane-button:hover:not(:disabled) .arcane-button-icon::before {
    inset: 1px;
    opacity: 1;
    transform: rotate(90deg);
}
.arcane-button.is-active .arcane-button-icon::after,
.arcane-button:hover:not(:disabled) .arcane-button-icon::after {
    transform: rotate(135deg);
    box-shadow: 0 0 14px color-mix(in srgb, var(--arcane-color) 80%, transparent);
}

.arcane-button:focus-visible {
    outline: 2px solid var(--color-gold);
    outline-offset: 3px;
}
.arcane-button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
}

.arcane-button[aria-busy] {
    cursor: wait;
    opacity: 1;
}

/* SMALL: same look, less room. */
.arcane-button.is-sm {
    gap: 10px;
    max-height: 34px;
    padding: 5px 12px 5px 10px;
    font-size: 13px;
}
.arcane-button.is-sm .arcane-button-icon {
    width: 20px;
    height: 20px;
    font-size: 14px;
}
.arcane-button.is-sm .arcane-button-icon::before {
    inset: 4px 8px 4px 0;
}

/* ICON ONLY: the diamond in the middle, the colour fading out all around it. */
.arcane-button.is-icon-only {
    justify-content: center;
    padding: 7px 10px;
    background:
        radial-gradient(circle, color-mix(in srgb, var(--arcane-color) 34%, transparent), transparent 85%),
        linear-gradient(180deg, #2b1c12, #1e140d);
}

/* Phones: only the icon. The label is hidden from view, not from screen readers. */
@media (max-width: 743.98px) {
    .arcane-button.is-phone-icon {
        position: relative;
        justify-content: center;
        min-width: 44px;
        min-height: 40px;
        padding: 5px 8px;
    }
    .arcane-button.is-phone-icon .arcane-button-label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
}

@media (prefers-reduced-motion: reduce) {
    .arcane-button,
    .arcane-button-label,
    .arcane-button-icon::before,
    .arcane-button-icon::after {
        transition: none;
    }
}
</style>
