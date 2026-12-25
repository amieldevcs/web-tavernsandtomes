<script setup lang="ts">
import { computed } from 'vue'
import { bonusLines, itemClass, itemFacts, itemKind } from '@/lib/items'
import type { OwnedItem } from '@/types/inventory'

// What you see when pointing at an equipped item: damage and its type, range, bonuses, and in red
// what it asks of the character.
const props = defineProps<{ item: OwnedItem & { is_proficient?: boolean | null } }>()

const facts = computed(() => itemFacts(props.item).filter(([label]) => label !== 'Strength'))
const needs = computed(() => {
  const { item } = props
  return [
    item.armor?.strength_required && `Requires Strength ${item.armor.strength_required}`,
    item.requires_attunement && !item.is_attuned && `Requires attunement${item.attunement_by ? ` by ${item.attunement_by}` : ''}`,
    item.is_proficient === false && 'Not proficient',
  ].filter(Boolean)
})
</script>

<template>
  <div class="max-w-72 min-w-44 py-1 font-sans whitespace-normal" :class="itemClass(item)">
    <p class="font-tavern text-lg leading-tight text-(--rarity-text)">{{ item.name }}</p>
    <p class="mb-1 text-xs text-[#cdb994]">{{ itemKind(item) }}</p>
    <dl class="text-xs">
      <div v-for="[label, value] in facts" :key="label" class="flex justify-between gap-4">
        <dt class="text-[#cdb994]">{{ label }}</dt><dd class="text-right font-bold">{{ value }}</dd>
      </div>
    </dl>
    <p v-if="bonusLines(item).length" class="mt-1 text-xs font-bold text-shine">{{ bonusLines(item).join(', ') }}</p>
    <p v-if="item.is_attuned" class="mt-1 text-xs font-bold text-blue">✦ Attuned</p>
    <p v-for="need in needs" :key="String(need)" class="mt-1 text-xs font-bold text-[#ff8a80]">{{ need }}</p>
  </div>
</template>
