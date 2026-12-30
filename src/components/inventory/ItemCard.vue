<script setup lang="ts">
import { computed } from 'vue'
import ItemPicture from './ItemPicture.vue'
import ItemTags from './ItemTags.vue'
import TomeCard from '@/components/tome/TomeCard.vue'
import TomeText from '@/components/tome/TomeText.vue'
import { bonusLines, itemClass, itemFacts, itemKind } from '@/lib/items'
import { formatMoney } from '@/lib/money'
import type { ItemDetails, OwnedItem } from '@/types/inventory'

// One item as a card from the tome: name, picture in a diamond, its numbers, and what it does.
const props = defineProps<{
  item: ItemDetails & Partial<OwnedItem>
  owner?: string // who has it, where that isn't clear from the page
}>()

const facts = computed(() => {
  const rows: [string, string | null | undefined][] = [
    ...itemFacts(props.item),
    ['Quantity', props.item.quantity === undefined ? null : String(props.item.quantity)],
    ['Worth', worth.value],
    ['Weight', props.item.weight ? `${props.item.weight} lb` : null],
  ]
  return rows.filter((r): r is [string, string] => !!r[1])
})
const worth = computed(() => {
  const each = props.item.own_value_cp // not the price from the rules, see OwnedItem
  if (!each) return null
  const n = props.item.quantity ?? 1
  return n > 1 ? `${formatMoney(each)} each, ${formatMoney(each * n)} in all` : formatMoney(each)
})
const bonuses = computed(() => bonusLines(props.item))
</script>

<template>
  <TomeCard :name="item.name" :kind="itemKind(item)" :facts="facts" :source="item.source" :class="itemClass(item)">
    <template #picture><ItemPicture :item="item" class="size-32" /></template>
    <template #tags>
      <ItemTags :item="{ ...item, tags: item.tags }" class="justify-center" />
      <p v-if="item.requires_attunement && item.attunement_by" class="text-center text-xs text-[#a9cdd9]">Attunement by {{ item.attunement_by }}</p>
      <ul v-if="bonuses.length" class="flex flex-wrap justify-center gap-x-4 gap-y-1 font-bold text-shine">
        <li v-for="b in bonuses" :key="b">{{ b }}</li>
      </ul>
    </template>
    <template #facts><div v-if="owner"><dt>Owner</dt><dd class="text-[#ffb36b]">{{ owner }}</dd></div></template>

    <slot />

    <template #text>
      <TomeText :text="item.description" empty="Nobody has written about this item yet." />
      <p v-if="item.note" class="border-l-2 border-gold pl-3 text-sm wrap-anywhere text-[#e6d5b3] italic">{{ item.note }}</p>
    </template>
  </TomeCard>
</template>
