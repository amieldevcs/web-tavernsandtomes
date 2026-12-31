<script setup lang="ts">
// Inside a tooltip on the sheet: how a number is made up, and which bonuses of worn items don't
// count right now (not attuned, or a condition isn't met).
defineProps<{ how: string; idle?: string[] }>()
</script>

<template>
  <div class="max-w-72 font-sans text-xs whitespace-normal">
    <p class="font-bold">{{ how }}</p>
    <template v-if="idle?.length">
      <p class="mt-1.5 text-[#cdb994]">Doesn't count now:</p>
      <p v-for="b in idle" :key="b" class="text-shine">{{ b }}</p>
    </template>
  </div>
</template>
