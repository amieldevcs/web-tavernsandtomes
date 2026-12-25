<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { COINS, COIN_KEYS, biggestCoin, toCopper, type Coin } from '@/lib/money'

// An amount and which coin. v-model is always copper; null = empty.
//
// v-model:coin where the coin itself matters (a purse holds silver, not "10 gp worth of silver").
// Without it only the worth counts, and the amount is shown in whatever coin reads best.
const model = defineModel<number | null>({ required: true })
const coinModel = defineModel<Coin | null>('coin', { default: null })
const props = withDefaults(defineProps<{ id?: string; label: string; hideLabel?: boolean; signed?: boolean /* below zero is allowed */; placeholder?: string }>(), { placeholder: '0' })

const inputId = props.id ?? useId()
const coinMatters = coinModel.value !== null

function shown(copper: number | null): { amount: number | ''; coin: Coin } {
  if (coinModel.value) return { amount: copper ? copper / COINS[coinModel.value].copper : '', coin: coinModel.value }
  return copper ? biggestCoin(copper) : { amount: '', coin: 'gp' }
}
const start = shown(model.value)
// v-model on a number input gives a number, or '' when it's empty.
const amount = ref<number | ''>(start.amount)
const coin = ref<Coin>(start.coin)

const copper = () => (amount.value === '' ? null : toCopper(Number(amount.value), coin.value))
watch([amount, coin], () => {
  model.value = copper()
  if (coinMatters) coinModel.value = coin.value
})
// Changed from outside (the form was emptied, or another item was picked).
watch([model, coinModel], ([value, unit]) => {
  if (value === copper() && (!coinMatters || unit === coin.value)) return
  const next = shown(value)
  amount.value = next.amount
  coin.value = next.coin
})
</script>

<template>
  <div>
    <label :for="inputId" class="tome-label" :class="{ 'sr-only': hideLabel }"><slot name="label">{{ label }}</slot></label>
    <div class="flex">
      <input :id="inputId" v-model="amount" type="number" :min="signed ? undefined : 0" step="any" :placeholder="placeholder" class="tome-input min-w-0 rounded-r-none" />
      <select v-model="coin" :aria-label="`${label}: coin`" class="tome-input !w-20 shrink-0 rounded-l-none border-l-0">
        <option v-for="c in COIN_KEYS" :key="c" :value="c" :title="COINS[c].label">{{ c.toUpperCase() }}</option>
      </select>
    </div>
  </div>
</template>
