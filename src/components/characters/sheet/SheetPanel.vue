<script setup lang="ts">
import { useId } from 'vue'
import RpgIcon from '@/components/common/RpgIcon.vue'

// One framed partition of the character sheet: a thin engraved border with a wine-red title
// banner on top. The title slot content is optional.
defineProps<{
    title?: string
    icon?: string // rpg-awesome name
}>()

const id = useId()
</script>

<template>
    <section class="sheet-panel scroll-mt-20" :aria-labelledby="title ? id : undefined">
        <h3 v-if="title" :id="id" class="sheet-banner font-tavern">
            <RpgIcon v-if="icon" :name="icon" class="text-base leading-none text-shine" />
            {{ title }}
        </h3>
        <slot />
    </section>
</template>

<style scoped>
/* 9-slice frame: see the comment in sheet-panel.svg. */
.sheet-panel {
    border: 20px solid transparent;
    border-image: url('../../../assets/app/sheet-panel.svg') 24 / 20px stretch;
}

.sheet-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    margin: -4px 0 12px;
    padding: 5px 24px;
    background: linear-gradient(180deg, #7d282d, var(--color-maroon) 55%, #551519);
    color: var(--color-cream);
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    line-height: 1.4;
    text-align: center;
    /* Pointed ends, like a cloth banner */
    clip-path: polygon(0 50%, 12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%);
}

/* Phones: a thinner frame, so there is more room inside. */
@media (max-width: 743.98px) {
    .sheet-panel {
        border-width: 11px;
        border-image-width: 11px;
    }
    .sheet-banner {
        margin-top: 0;
        padding-inline: 16px;
        font-size: 0.95rem;
    }
}
</style>
