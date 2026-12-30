<script setup lang="ts">
import { ref, watch } from 'vue'
import GameIcon from '@/components/inventory/GameIcon.vue'

// A picture in a frame of its colour, or an icon when there is none. The parent sets the size and
// the colour.
const props = defineProps<{ src?: string | null; icon: string }>()

const broken = ref(false)
watch(() => props.src, () => (broken.value = false))
</script>

<template>
  <span class="picture">
    <img v-if="src && !broken" :src="src" alt="" loading="lazy" @error="broken = true" />
    <GameIcon v-else :name="icon" class="icon" />
  </span>
</template>

<style scoped>
.picture {
  container-type: size;
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  overflow: hidden;
  border: 1.5px solid var(--rarity);
  border-radius: 4px;
  background: radial-gradient(circle, color-mix(in srgb, var(--rarity) 38%, #1a110b), #120c08 78%);
  box-shadow: inset 0 0 0 2px #0d0906, inset 0 0 0 3px color-mix(in srgb, var(--rarity) 35%, transparent);
}
img {
  width: 100%;
  height: 100%;
  padding: 6%;
  object-fit: contain;
}
.icon {
  color: var(--rarity-text);
  font-size: 58cqmin;
  line-height: 1;
  filter: drop-shadow(0 0 5px color-mix(in srgb, var(--rarity) 60%, transparent));
}
</style>
