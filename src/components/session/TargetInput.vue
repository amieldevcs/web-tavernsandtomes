<script setup lang="ts">
import { computed } from 'vue'

// One or more targets as text ("Goblin 1, Goblin 2"), with a chip for everybody who can be one.
// The box stays free text: a door or the boss without initiative is a target too.
const model = defineModel<string>({ required: true })
defineProps<{ id: string; names: string[]; inputClass?: string | string[]; placeholder?: string }>()

const chosen = computed(() => model.value.split(',').map((t) => t.trim()).filter(Boolean))
const has = (name: string) => chosen.value.includes(name)
function toggle(name: string) {
  model.value = (has(name) ? chosen.value.filter((t) => t !== name) : [...chosen.value, name]).join(', ')
}
</script>

<template>
  <div>
    <input :id="id" v-model="model" type="text" maxlength="500" :placeholder="placeholder" :class="inputClass" />
    <div v-if="names.length" class="mt-1 flex flex-wrap gap-1" role="group" aria-label="Pick targets">
      <button
        v-for="name in names" :key="name" type="button" :aria-pressed="has(name)"
        class="cursor-pointer rounded-full border px-2 text-xs leading-5 focus-visible:outline-2 focus-visible:outline-gold"
        :class="has(name) ? 'border-shine bg-gold font-bold text-ink' : 'border-gold/60 bg-leather/60 text-cream hover:border-shine'" @click="toggle(name)"
      >{{ name }}</button>
    </div>
  </div>
</template>
