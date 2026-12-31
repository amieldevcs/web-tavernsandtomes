<script setup lang="ts">
// A number as a normal text box. <input type="number"> changes its value when you scroll the page
// with the mouse over it, so a 15 became a 12 without anybody noticing. Here only digits (and a
// minus sign or a decimal point, when allowed) get in; anything else is refused as you type.
//
// v-model is the text: '' = empty, "-" = still typing.
const model = defineModel<string | number>({ required: true })
const props = defineProps<{ signed?: boolean; decimal?: boolean }>()

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const pattern = new RegExp(`^${props.signed ? '-?' : ''}\\d*${props.decimal ? '(?:\\.\\d*)?' : ''}$`)
  // "−" is what our own texts use for minus, "," is a decimal point on many keyboards.
  const text = input.value.trim().replace('−', '-').replace(',', '.')
  if (pattern.test(text)) model.value = text
  // Vue doesn't redraw when nothing changed, so the refused character has to be taken out here.
  if (input.value !== String(model.value)) input.value = String(model.value)
}
</script>

<template>
  <input :value="model" type="text" :inputmode="signed ? 'text' : decimal ? 'decimal' : 'numeric'" autocomplete="off" @input="onInput" />
</template>
