<script setup lang="ts">
import { computed } from 'vue'
import { resolveArcaneColor, type ArcaneColor, type Intent } from '@/lib/intent'

// Plain arcane text button. Same colour rules as ArcaneButton: intent + tone, with
// `color` as an explicit override for category colours.
const props = withDefaults(defineProps<{
    intent?: Intent
    tone?: string
    color?: ArcaneColor
}>(), { intent: 'secondary', tone: undefined, color: undefined })

const glow = computed(() => `arcane-${resolveArcaneColor(props.intent, props.tone, props.color)}`)
</script>
<template>

    <button class="
        btn-arcane btn-icon
        relative overflow-hidden flex gap-2 items-center
        px-5 py-3
        font-tavern text-sm font-bold leading-3 tracking-wide"
        :class="glow">
        <slot />
    </button>

</template>
<style>
.btn-arcane {
    border: 2px solid transparent;
    /* border-bottom-color: var(--color-stone); */
    color: var(--color-ink);
    background: transparent;
    cursor: pointer;

    transition: 0.45s all;
}
.btn-arcane:hover {
  border-top-color: var(--arcane-color);
  border-bottom-color: var(--arcane-color);
  /* animation: neon-pulse 1s ease-in-out infinite alternate; */
}

/* Text glow */
.btn-arcane:hover span {
  text-shadow:
    0 0 2px var(--arcane-color),
    0 0 3px var(--arcane-color),
    0 0 40px var(--arcane-color);
}


/* Icon wrapper */
.btn-icon {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    /* width: 32px;
    height: 32px; */
    isolation: isolate;
}

/* Gold diamond */
.btn-icon::before {
    content: '';
    position: absolute;
    width: 26px;
    height: 26px;
    border: 2px solid transparent;
    z-index: -1;
    transition: all 0.3s ease;
    transform: rotate(45deg);
    /* border-radius: 50%; */

    left: 17px;
}

.btn-icon::after {
    content: '';
    position: absolute;
    width: 40px;
    height: 40px;
    border: 1px solid transparent;
    border-radius: 2px;
    transform: rotate(45deg);
    z-index: -1;
    transition: all 0.3s ease;
    /* border-radius: 50%; */

    left: 10px;
}


.btn-arcane:hover.btn-icon::after,
.btn-arcane.is-active.btn-icon::after {
    animation: neon-pulse-large 1s ease-in-out infinite alternate;
    border-color: var(--arcane-color);
}

.btn-arcane:hover.btn-icon::before {
    border-color: var(--arcane-color);
    
}

</style>