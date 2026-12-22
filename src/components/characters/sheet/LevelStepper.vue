<script setup lang="ts">
// A level with - and + beside it.
const model = defineModel<number>({ required: true })
withDefaults(defineProps<{ label: string; min?: number; max?: number; compact?: boolean }>(), { min: 1, max: 20 })

const buttonClass =
    'grid place-items-center border border-paper-edge bg-cream/60 text-xl leading-none font-bold text-maroon hover:border-maroon disabled:opacity-40 disabled:hover:border-paper-edge focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold'
</script>

<template>
    <div class="inline-flex items-center" :class="compact ? 'gap-1' : 'gap-2'" role="group" :aria-label="label">
        <button type="button" :class="[buttonClass, compact ? 'size-7' : 'size-9']" :disabled="model <= min" :aria-label="`${label}: level down`" @click="model--">−</button>
        <output class="text-center font-tavern leading-none text-ink" :class="compact ? 'w-7 text-xl' : 'w-9 text-2xl'">{{ model }}</output>
        <button type="button" :class="[buttonClass, compact ? 'size-7' : 'size-9']" :disabled="model >= max" :aria-label="`${label}: level up`" @click="model++">+</button>
    </div>
</template>
