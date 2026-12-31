<script setup lang="ts">
import { computed } from 'vue'
import CoinIcon from './CoinIcon.vue'
import { COINS, coinList, moneyCoins, type Coin } from '@/lib/money'

// "+2 PP 5 GP": green for money in, red for money out. The icon behind it has the colour of the coin.
const props = withDefaults(defineProps<{ copper: number; coin?: Coin | null; bare?: boolean /* no icons: there is one beside it */ }>(), { coin: 'gp' })

const coins = computed(() => coinList(moneyCoins(props.copper, props.coin ?? 'gp')))
</script>

<template>
  <span class="inline-flex items-baseline gap-1 font-bold whitespace-nowrap" :class="copper < 0 ? 'text-red-700' : 'text-green-700'">
    <span>{{ copper < 0 ? '−' : '+' }}</span>
    <span v-for="[c, count] in coins" :key="c">
      {{ count.toLocaleString('en-US') }} <abbr class="uppercase no-underline" :aria-label="COINS[c].label">{{ c }}</abbr><CoinIcon v-if="!bare" :coin="c" class="ms-1" />
    </span>
  </span>
</template>
