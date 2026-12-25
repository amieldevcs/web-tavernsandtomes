<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { COINS, COIN_KEYS, biggestCoin, toCopper, type Coin } from '@/lib/money'

// An amount and which coin. v-model is always copper; null = empty.
const model = defineModel<number | null>({ required: true })
const props = withDefaults(defineProps<{ id?: string; label: string; hideLabel?: boolean; signed?: boolean /* below zero is allowed */; coin?: Coin; placeholder?: string }>(), { coin: 'gp', placeholder: '0' })

const inputId = props.id ?? useId()
const start = model.value ? biggestCoin(model.value) : null
// v-model on a number input gives a number, or '' when it's empty.
const amount = ref<number | ''>(start?.amount ?? '')
const coin = ref<Coin>(start?.coin ?? props.coin)

const copper = () => (amount.value === '' ? null : toCopper(Number(amount.value), coin.value))
watch([amount, coin], () => (model.value = copper()))
// Changed from outside (the form was emptied, or another item was picked).
watch(model, (value) => {
  if (value === copper()) return
  const next = value ? biggestCoin(value) : null
  amount.value = next?.amount ?? ''
  coin.value = next?.coin ?? props.coin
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
