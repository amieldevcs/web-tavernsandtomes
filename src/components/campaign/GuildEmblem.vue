<script setup lang="ts">
import RpgIcon from '@/components/common/RpgIcon.vue'

// The guild's emblem in a gold ring; a plain shield until one is uploaded.
defineProps<{ src: string | null }>()
</script>

<template>
    <span class="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-3 border-gold bg-leather text-timber shadow-[0_0_0_3px_var(--color-leather),0_0_18px_#ca901166]">
        <img v-if="src" :src="src" alt="" class="size-full object-cover" />
        <RpgIcon v-else name="shield" class="text-5xl leading-none" />
    </span>
</template>
