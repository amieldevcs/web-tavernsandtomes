<script setup lang="ts">
// A sticky-note ribbon: a rectangle with a pointed tip. Only the colour is shown; `label` is its
// name for screen readers and the hover tooltip.
defineProps<{ hex: string; label: string }>()
</script>

<template>
    <span class="ribbon" :style="{ backgroundColor: hex }" :title="label"><span class="sr-only">{{ label }}</span></span>
</template>

<style scoped>
.ribbon {
    display: block;
    width: 64px;
    height: 28px;
    /* A soft fold, so it reads as paper rather than a flat label */
    background-image: linear-gradient(90deg, #0000002e, transparent 14px);
    clip-path: polygon(0 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 0 100%);
}
</style>
