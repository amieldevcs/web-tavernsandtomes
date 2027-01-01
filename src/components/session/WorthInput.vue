<script setup lang="ts">
import { ref, watch } from 'vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { isGem } from '@/lib/items'
import type { ItemChoice } from '@/types/inventory'

// What one of an item is worth, in copper. Hardly ever needed except for gems, so it's a small
// link until somebody asks for it; a gem asks by itself. Give it a :key with the item's name, so
// another item starts closed again.
const model = defineModel<number | null>({ required: true })
const props = defineProps<{ id: string; item: ItemChoice }>()

const open = ref(model.value !== null || isGem(props.item))
watch(model, (value) => { if (value !== null) open.value = true })
</script>

<template>
  <MoneyInput v-if="open" :id="id" v-model="model" label="Worth, each" hide-label placeholder="Worth, each" />
  <button v-else type="button" class="cursor-pointer text-start text-xs underline" :aria-label="`Add what ${item.name} is worth`" @click="open = true">+ worth</button>
</template>
