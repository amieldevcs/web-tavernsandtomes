<script setup lang="ts">
// The paper of one diary page: ruled lines, a red margin line and punched holes. Used both for
// reading an entry and for writing one, so the text sits on the lines in both. The `ribbon`
// slot sticks out of the right edge.
</script>

<template>
    <div class="relative me-4 sm:me-8">
        <div class="page">
            <span aria-hidden="true" class="holes"></span>
            <slot />
        </div>
        <div v-if="$slots.ribbon" class="absolute top-5 -right-4 drop-shadow-[0_2px_2px_#3e271955] sm:-right-8">
            <slot name="ribbon" />
        </div>
    </div>
</template>

<style scoped>
.page {
    --line: 28px;
    position: relative;
    padding: 18px 28px var(--line) 68px;
    background-color: #fffaf0;
    /* Red margin line, then a rule every 28px (the text's line height). */
    background-image:
        linear-gradient(90deg, transparent 54px, #b4545466 54px, #b4545466 55px, transparent 55px),
        repeating-linear-gradient(transparent 0 calc(var(--line) - 1px), #a7835547 calc(var(--line) - 1px) var(--line));
    background-position: 0 0, 0 18px;
    /* A second sheet peeking out below */
    box-shadow: 0 1px 2px #3e271940, 3px 4px 0 -1px #f3e7cc, 3px 4px 2px #3e271940, 0 8px 18px #3e27192b;
}

.holes {
    position: absolute;
    top: 24px;
    bottom: 14px;
    left: 20px;
    width: 14px;
    background: radial-gradient(circle at 7px 7px, #cdb68c 5.5px, #8a6440 6px, transparent 7px) 0 0 / 14px 56px no-repeat space; /* space: only whole holes */
}

@media (max-width: 640px) {
    .page {
        padding-inline: 48px 18px;
        background-position: -16px 0, 0 18px;
    }
    .holes {
        left: 10px;
    }
}
</style>
