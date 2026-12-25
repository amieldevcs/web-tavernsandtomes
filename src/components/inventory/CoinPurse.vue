<script setup lang="ts">
import { computed } from 'vue'
import { COINS, coinsOf, formatMoney, type Coin } from '@/lib/money'

// Money as coins, on dark leather. Below zero (the log spent more than the party had) it's red.
const props = defineProps<{
  copper: number
  title: string
  bare?: boolean // only the coins, on parchment; the title is still read out
}>()

// Always gold; the others only when there are any.
const coins = computed(() => coinsOf(props.copper).filter(([coin, count]) => count > 0 || coin === 'gp'))
const COLORS: Record<Coin, string> = { ad: '#9be7ff', pp: '#dfe7ee', gp: '#f2be3a', ep: '#c9d39a', sp: '#b9bec4', cp: '#d08a5a' }
</script>

<template>
  <section :class="bare ? 'bare' : 'purse'" :aria-label="`${title}: ${formatMoney(copper)}`">
    <h3 v-if="!bare" class="font-tavern text-lg leading-tight text-shine">{{ title }}</h3>
    <ul class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <li v-if="copper < 0" class="short font-bold">Short by</li>
      <li v-for="[coin, count] in coins" :key="coin" class="flex items-center gap-1.5" :title="COINS[coin].label">
        <span class="coin" :style="{ '--coin': COLORS[coin] }" aria-hidden="true"></span>
        <span class="count text-lg font-bold" :class="copper < 0 ? 'short' : ''">{{ count.toLocaleString('en-US') }}</span>
        <span class="unit text-xs uppercase">{{ coin }}</span>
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
  color: var(--color-parchment);
}
.purse .unit { color: #cdb994; }
.purse .short { color: #ff9d92; }

.bare { display: flex; align-items: center; justify-content: flex-end; gap: 0.6rem; color: var(--color-ink); }
.bare ul { justify-content: flex-end; column-gap: 0.55rem; }
.bare li { gap: 0.25rem; }
.bare .count { font-size: 1rem; }
.bare .unit { color: var(--color-almond); }
.bare .short { color: #a81414; }
.coin {
  width: 0.95rem;
  height: 0.95rem;
  border: 1.5px solid color-mix(in srgb, var(--coin) 55%, #000);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff9, transparent 45%), var(--coin);
}
</style>
