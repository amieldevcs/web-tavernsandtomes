<script setup lang="ts">
// A sticky-note ribbon: a rectangle with a pointed tip.
defineProps<{ hex: string }>()
</script>

<template>
    <span class="ribbon" :style="{ backgroundColor: hex }"><slot /></span>
</template>

<style scoped>
.ribbon {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 2px 24px 2px 12px;
    color: var(--color-cream);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
    /* A soft fold, so it reads as paper rather than a flat label */
    background-image: linear-gradient(90deg, #0000002e, transparent 14px);
    clip-path: polygon(0 0, calc(100% - 13px) 0, 100% 50%, calc(100% - 13px) 100%, 0 100%);
}
</style>
