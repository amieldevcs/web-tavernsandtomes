<script setup lang="ts">
import { computed } from 'vue'
import ItemPicture from './ItemPicture.vue'
import ItemTags from './ItemTags.vue'
import TomeRow from '@/components/tome/TomeRow.vue'
import { SLOT_INFO, bonusLines, itemClass } from '@/lib/items'
import { formatMoney } from '@/lib/money'
import type { OwnedItem } from '@/types/inventory'

// One owned item in a list. Compact (character sheet): only the name, magical / attuned and what
// it gives. Full (party inventory): also the description, the value and who has it.
// Everything else is on the card that opens on click.
const props = defineProps<{
  item: OwnedItem
  compact?: boolean
  selected?: boolean
  owner?: string // "Gor'thar"; none = the party
  warning?: string // "Not proficient"
  removable?: boolean // shows [x]
}>()
defineEmits<{ open: []; remove: [] }>()

const bonuses = computed(() => bonusLines(props.item).join(' · '))
</script>

<template>
  <TomeRow :selected="selected" :compact="compact" :class="itemClass(item)" @open="$emit('open')">
    <ItemPicture :item="item" :class="compact ? 'size-10' : 'size-14 max-md:size-11'" />

    <span class="min-w-0 flex-1">
      <span class="flex flex-wrap items-baseline gap-x-2">
        <span class="font-tavern leading-tight wrap-anywhere text-(--rarity-text)" :class="compact ? 'text-base' : 'text-lg max-md:text-base'">{{ item.name }}</span>
        <span v-if="bonuses" class="text-xs font-bold text-shine">{{ bonuses }}</span>
      </span>
      <span v-if="!compact && item.description" class="line-clamp-1 text-xs text-[#cdb994]">{{ item.description.replace(/\*/g, '') }}</span>
      <ItemTags :item="item" :short="compact" class="mt-1" />
      <span v-if="warning" class="text-xs font-bold text-[#ff9d92]">{{ warning }}</span>
    </span>

    <span v-if="!compact" class="hidden w-32 shrink-0 text-right text-xs text-[#cdb994] sm:block">
      <template v-if="owner">
        <span class="block truncate font-bold text-parchment">{{ owner }}</span>
        <span>{{ item.slot ? `Equipped: ${SLOT_INFO[item.slot].label}` : 'Carried' }}</span>
      </template>
      <span v-else>Party inventory</span>
    </span>
    <span class="shrink-0 text-right" :class="compact ? 'min-w-8' : 'w-24 max-md:w-auto max-md:min-w-8'">
      <span class="block font-tavern text-lg leading-tight">× {{ item.quantity }}</span>
      <span v-if="!compact && item.own_value_cp" class="block text-xs text-shine">{{ formatMoney(item.own_value_cp) }}</span>
    </span>
    <template v-if="removable" #end>
      <button type="button" class="tome-small is-danger" :aria-label="`Remove ${item.name}`" title="Remove" @click="$emit('remove')">✕</button>
    </template>
  </TomeRow>
</template>
