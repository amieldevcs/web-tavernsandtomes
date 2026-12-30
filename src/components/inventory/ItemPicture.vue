<script setup lang="ts">
import TomePicture from '@/components/tome/TomePicture.vue'
import { itemClass, itemIcon } from '@/lib/items'
import type { ItemDetails } from '@/types/inventory'

// An item's picture. Most have none: they get an icon that fits (an axe, a cloak, a gem).
defineProps<{ item: Pick<ItemDetails, 'name' | 'category' | 'rarity' | 'tags' | 'image_url'> }>()
</script>

<template>
  <TomePicture :src="item.image_url" :icon="itemIcon(item)" :class="itemClass(item)" />
</template>
