<script setup lang="ts">
import { computed } from 'vue'
import ItemPicture from './ItemPicture.vue'
import ItemTags from './ItemTags.vue'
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
  <div class="row item-leather" :class="[itemClass(item), { compact, selected }]">
  <button type="button" class="open" :aria-pressed="selected" @click="$emit('open')">
    <ItemPicture :item="item" :class="compact ? 'size-10' : 'size-14'" />

    <span class="min-w-0 flex-1">
      <span class="flex flex-wrap items-baseline gap-x-2">
        <span class="font-tavern leading-tight wrap-anywhere text-(--rarity-text)" :class="compact ? 'text-base' : 'text-lg'">{{ item.name }}</span>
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
    <span class="shrink-0 text-right" :class="compact ? 'min-w-8' : 'w-24'">
      <span class="block font-tavern text-lg leading-tight">× {{ item.quantity }}</span>
      <span v-if="!compact && item.own_value_cp" class="block text-xs text-shine">{{ formatMoney(item.own_value_cp) }}</span>
    </span>
  </button>
  <button v-if="removable" type="button" class="remove" :aria-label="`Remove ${item.name}`" title="Remove" @click="$emit('remove')">✕</button>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  border-radius: 4px;
  transition: box-shadow 0.18s, border-color 0.18s;
}
.open {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.85rem;
  padding: 0.45rem 0.9rem 0.45rem 0.45rem;
  text-align: left;
  cursor: pointer;
}
.compact .open { gap: 0.6rem; padding: 0.3rem 0.6rem 0.3rem 0.3rem; }
.remove {
  display: grid;
  flex: none;
  width: 1.6rem;
  height: 1.6rem;
  margin-right: 0.6rem;
  place-items: center;
  border: 1px solid #6a553a;
  border-radius: 3px;
  color: #cdb994;
  font-size: 0.75rem;
  cursor: pointer;
}
.remove:hover, .remove:focus-visible { border-color: #f14534; background: #5b1a17; color: #ffd4ce; }
.row:hover,
.row.selected {
  border-color: var(--rarity);
  box-shadow: 0 0 5px color-mix(in srgb, var(--rarity) 70%, transparent), 0 0 18px color-mix(in srgb, var(--rarity) 30%, transparent);
}
.open:focus-visible { border-radius: 4px; outline: 2px solid var(--color-shine); outline-offset: 2px; }
</style>
