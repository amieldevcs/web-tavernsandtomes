<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { COINS, COIN_KEYS, biggestCoin, readMoney, toCopper, type Coin } from '@/lib/money'

// An amount and which coin. v-model is always copper; null = empty. The coin can be typed too:
// "15 sp", "2.5pp". A text box, because a number box changes when you scroll over it.
//
// v-model:coin where the coin itself matters (a purse holds silver, not "10 gp worth of silver").
// Without it only the worth counts, and the amount is shown in whatever coin reads best.
const model = defineModel<number | null>({ required: true })
const coinModel = defineModel<Coin | null>('coin', { default: null })
const props = withDefaults(defineProps<{ id?: string; label: string; hideLabel?: boolean; signed?: boolean /* below zero is allowed */; placeholder?: string }>(), { placeholder: '0' })

const inputId = props.id ?? useId()
const coinMatters = coinModel.value !== null

function shown(copper: number | null): { amount: string; coin: Coin } {
  if (coinModel.value) return { amount: copper ? String(copper / COINS[coinModel.value].copper) : '', coin: coinModel.value }
  if (!copper) return { amount: '', coin: 'gp' }
  const best = biggestCoin(copper)
  return { amount: String(best.amount), coin: best.coin }
}
const start = shown(model.value)
const amount = ref(start.amount) // only the number, also when a coin was typed behind it
const coin = ref<Coin>(start.coin)

const letters = ref('') // a coin that is still being typed: the "g" of "15 g"

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const read = readMoney(input.value)
  if (read && (props.signed || !read.amount.startsWith('-'))) {
    amount.value = read.amount
    letters.value = read.coin ? '' : (/\s*[a-z]*$/i.exec(input.value)?.[0] ?? '')
    if (read.coin) coin.value = read.coin
  }
  input.value = amount.value + letters.value // takes out what isn't an amount
}

const copper = () => (/\d/.test(amount.value) ? toCopper(Number(amount.value), coin.value) : null)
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
      <input :id="inputId" :value="amount + letters" type="text" :inputmode="signed ? 'text' : 'decimal'" autocomplete="off" :placeholder="placeholder" class="tome-input min-w-0 rounded-r-none" @input="onInput" @blur="letters = ''" />
      <select v-model="coin" :aria-label="`${label}: coin`" class="tome-input !w-20 shrink-0 rounded-l-none border-l-0">
        <option v-for="c in COIN_KEYS" :key="c" :value="c" :aria-label="COINS[c].label">{{ c.toUpperCase() }}</option>
      </select>
    </div>
  </div>
</template>
