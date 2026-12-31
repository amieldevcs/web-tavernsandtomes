<script setup lang="ts">
import NumberInput from '@/components/common/NumberInput.vue'
import { setRoll, type RollFields } from '@/lib/rolls'
import { DICE, type Die } from '@/types/session'

// One roll in one row: [d20][die]+[mod]=[total], and whatever the slot adds (✓ ✗). Type the die or
// the total, whichever was called out: the other one is worked out (lib/rolls.ts).
const model = defineModel<RollFields>({ required: true })
const die = defineModel<Die | null>('die', { default: null }) // left out = no choice of die
defineProps<{ id?: string; label: string; invalid?: boolean; rolled?: string /* the placeholder of the first box */; compact?: boolean /* no other placeholders */ }>()

const set = (box: 'result' | 'modifier' | 'total', value: string | number) => (model.value = setRoll(model.value, box, String(value)))
const box = 'min-w-0 border-y border-r bg-parchment/90 py-1.5 text-center text-sm text-ink focus:relative focus:z-1'
const sign = 'grid w-5 shrink-0 place-items-center border-y border-gold bg-leather/60 text-xs font-bold text-cream select-none'
</script>

<template>
  <div role="group" :aria-label="label" class="flex min-w-0 items-stretch">
    <slot name="before" />
    <select v-if="die" v-model="die" aria-label="Die" class="w-16 shrink-0 border border-gold bg-parchment/90 py-1.5 ps-2 pe-5 text-sm text-ink" :class="{ 'rounded-l': !$slots.before }">
      <option v-for="d in DICE" :key="d" :value="d">{{ d }}</option>
    </select>
    <NumberInput
      :id="id" :model-value="model.result" :aria-label="`${label}: rolled`" :aria-invalid="invalid || undefined" :placeholder="rolled ?? 'Roll'" class="w-14 flex-1 px-1"
      :class="[box, invalid ? 'border-red' : 'border-gold', { 'rounded-l border-l': !die && !$slots.before }]" @update:model-value="set('result', $event)"
    />
    <span :class="sign" aria-hidden="true">+</span>
    <NumberInput :model-value="model.modifier" signed :aria-label="`${label}: modifier`" :placeholder="compact ? '' : 'Mod'" class="w-12 flex-1 border-gold px-1" :class="box" @update:model-value="set('modifier', $event)" />
    <span :class="sign" aria-hidden="true">=</span>
    <NumberInput
      :model-value="model.total" signed :aria-label="`${label}: total`" :placeholder="compact ? '' : 'Total'" class="w-14 flex-1 px-1 font-bold" :class="[box, invalid ? 'border-red' : 'border-gold', { 'rounded-r': !$slots.default }]"
      @update:model-value="set('total', $event)"
    />
    <slot />
  </div>
</template>
