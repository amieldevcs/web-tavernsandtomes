<script setup lang="ts">
import { ref, watch } from 'vue'
import { usePlayerIdentity } from '@/composables/usePlayerIdentity'

// The logged-in player's round avatar: their character's profile picture, or their initials
// on a leather disc when there's no picture (or it fails to load). Size via class, e.g. size-9.
const { avatarUrl, initials, displayName } = usePlayerIdentity()

// A broken image URL (file deleted, storage link missing) falls back to the initials.
const broken = ref(false)
watch(avatarUrl, () => (broken.value = false))
</script>

<template>
  <span class="grid shrink-0 place-items-center overflow-hidden rounded-full border border-[#ab7845] bg-[radial-gradient(circle_at_30%_20%,#805235,#352119)] font-playfair text-sm font-bold text-[#ffe0ab]">
    <img
      v-if="avatarUrl && !broken"
      :src="avatarUrl"
      :alt="`${displayName}'s profile picture`"
      class="size-full object-cover"
      @error="broken = true"
    />
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>
