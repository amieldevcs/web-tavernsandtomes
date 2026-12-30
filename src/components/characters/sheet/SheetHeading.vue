<script setup lang="ts">
import Separator2 from '@/components/elements/Separator2.vue'

// Title of a section of the sheet: a small cursive line above the title.
defineProps<{ title: string; eyebrow: string }>()
</script>

<template>
    <header class="scroll-mt-20 text-center">
        <p class="font-cursive text-3xl leading-none text-maroon">{{ eyebrow }}</p>
        <h2 class="font-tavern text-3xl leading-tight font-bold text-leather sm:text-4xl">{{ title }}</h2>
        <Separator2 padding="pt-2 pb-5" />
    </header>
</template>
