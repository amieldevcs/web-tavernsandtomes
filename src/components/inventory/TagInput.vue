<script setup lang="ts">
import { computed, ref, useId } from 'vue'

// Tags added by hand: click a suggestion, or type one and press Enter.
const model = defineModel<string[]>({ required: true })
const props = defineProps<{ suggestions: string[] }>()

const id = useId()
const text = ref('')
const shown = computed(() => [...new Set([...props.suggestions, ...model.value])])

function toggle(tag: string) {
  model.value = model.value.includes(tag) ? model.value.filter((t) => t !== tag) : [...model.value, tag]
}
function add() {
  const tag = text.value.trim().toLowerCase()
  if (tag && !model.value.includes(tag)) model.value = [...model.value, tag]
  text.value = ''
}
</script>

<template>
  <fieldset>
    <legend class="tome-label">Extra tags</legend>
    <div class="flex flex-wrap gap-1.5">
      <button
        v-for="tag in shown" :key="tag" type="button" :aria-pressed="model.includes(tag)"
        class="rounded border px-2 py-0.5 text-xs font-bold capitalize"
        :class="model.includes(tag) ? 'border-shine bg-gold text-ink' : 'border-almond bg-leather text-[#dccbb0] hover:border-gold'"
        @click="toggle(tag)"
      >{{ tag }}</button>
    </div>
    <label :for="id" class="sr-only">Another tag</label>
    <!-- Enter adds the tag instead of sending the form; so does leaving the field. -->
    <input :id="id" v-model="text" type="text" maxlength="30" placeholder="Another tag, then Enter" class="tome-input mt-2" @keydown.enter.prevent="add" @blur="add" />
  </fieldset>
</template>
