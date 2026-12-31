<script setup lang="ts">
import { faCoins } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { COIN_COLORS, type Coin } from '@/lib/money'

// A stack of coins in the colour of the coin. Only a picture: the text next to it names the coin.
defineProps<{ coin: Coin }>()
</script>

<template>
  <FontAwesomeIcon :icon="faCoins" class="coin-icon" :style="{ '--coin': COIN_COLORS[coin] }" />
</template>

<style scoped>
/* The dark edge keeps silver and platinum visible on parchment. */
.coin-icon { overflow: visible; color: var(--coin); }
.coin-icon :deep(path) { stroke: color-mix(in srgb, var(--coin) 40%, #1c0f04); stroke-width: 36; paint-order: stroke; }
</style>
