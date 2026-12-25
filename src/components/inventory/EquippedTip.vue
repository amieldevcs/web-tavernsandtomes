<script setup lang="ts">
import { bonusLines, itemClass, itemFacts, itemKind } from '@/lib/items'
import type { OwnedItem } from '@/types/inventory'

// What you see when pointing at an equipped item: damage and its type, range, bonuses.
defineProps<{ item: OwnedItem }>()
</script>

<template>
  <div class="max-w-72 min-w-44 py-1 font-sans whitespace-normal" :class="itemClass(item)">
    <p class="font-tavern text-lg leading-tight text-(--rarity-text)">{{ item.name }}</p>
    <p class="mb-1 text-xs text-[#cdb994]">{{ itemKind(item) }}</p>
    <dl class="text-xs">
      <div v-for="[label, value] in itemFacts(item)" :key="label" class="flex justify-between gap-4">
        <dt class="text-[#cdb994]">{{ label }}</dt><dd class="text-right font-bold">{{ value }}</dd>
      </div>
    </dl>
    <p v-if="bonusLines(item).length" class="mt-1 text-xs font-bold text-shine">{{ bonusLines(item).join(', ') }}</p>
    <p v-if="item.is_attuned" class="mt-1 text-xs font-bold text-blue">✦ Attuned</p>
    <p v-else-if="item.requires_attunement" class="mt-1 text-xs text-[#a9cdd9]">Requires attunement, not attuned yet</p>
  </div>
</template>
