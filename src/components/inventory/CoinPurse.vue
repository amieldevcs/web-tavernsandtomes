<script setup lang="ts">
import { computed } from 'vue'
import { COINS, coinsOf, formatMoney, type Coin } from '@/lib/money'

// Money as coins, on dark leather. Below zero (the log spent more than the party had) it's red.
const props = defineProps<{ copper: number; title: string }>()

// Always gold; the others only when there are any.
const coins = computed(() => coinsOf(props.copper).filter(([coin, count]) => count > 0 || coin === 'gp'))
const COLORS: Record<Coin, string> = { ad: '#9be7ff', pp: '#dfe7ee', gp: '#f2be3a', ep: '#c9d39a', sp: '#b9bec4', cp: '#d08a5a' }
</script>

<template>
  <section class="purse" :aria-label="`${title}: ${formatMoney(copper)}`">
    <h3 class="font-tavern text-lg leading-tight text-shine">{{ title }}</h3>
    <ul class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <li v-if="copper < 0" class="font-bold text-[#ff9d92]">Short by</li>
      <li v-for="[coin, count] in coins" :key="coin" class="flex items-center gap-1.5" :title="COINS[coin].label">
        <span class="coin" :style="{ '--coin': COLORS[coin] }" aria-hidden="true"></span>
        <span class="text-lg font-bold" :class="copper < 0 ? 'text-[#ff9d92]' : 'text-parchment'">{{ count.toLocaleString('en-US') }}</span>
        <span class="text-xs text-[#cdb994] uppercase">{{ coin }}</span>
      </li>
    </ul>
    <slot />
  </section>
</template>

<style scoped>
.purse {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1.5rem;
  border: 1px solid var(--color-gold);
  border-radius: 6px;
  background: linear-gradient(100deg, #4a3020, #1e140d);
  padding: 0.7rem 1rem;
}
.coin {
  width: 0.95rem;
  height: 0.95rem;
  border: 1.5px solid color-mix(in srgb, var(--coin) 55%, #000);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff9, transparent 45%), var(--coin);
}
</style>
