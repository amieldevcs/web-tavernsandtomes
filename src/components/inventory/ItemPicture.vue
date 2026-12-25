<script setup lang="ts">
import { ref, watch } from 'vue'
import GameIcon from './GameIcon.vue'
import { itemClass, itemIcon } from '@/lib/items'
import type { ItemDetails } from '@/types/inventory'

// An item's picture in a frame of its rarity. Most items have none: they get an icon that fits
// (an axe, a cloak, a gem). The parent sets the size.
const props = defineProps<{ item: Pick<ItemDetails, 'name' | 'category' | 'rarity' | 'tags' | 'image_url'> }>()

const broken = ref(false)
watch(() => props.item.image_url, () => (broken.value = false))
</script>

<template>
  <span class="picture" :class="itemClass(item)">
    <img v-if="item.image_url && !broken" :src="item.image_url" alt="" loading="lazy" @error="broken = true" />
    <GameIcon v-else :name="itemIcon(item)" class="icon" />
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
