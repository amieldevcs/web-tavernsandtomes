<script setup lang="ts">
import { computed } from 'vue'
import ItemPicture from './ItemPicture.vue'
import ItemTags from './ItemTags.vue'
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
  return rows.filter((r) => r[1])
})
const worth = computed(() => {
  const each = props.item.own_value_cp // not the price from the rules, see OwnedItem
  if (!each) return null
  const n = props.item.quantity ?? 1
  return n > 1 ? `${formatMoney(each)} each, ${formatMoney(each * n)} in all` : formatMoney(each)
})
const bonuses = computed(() => bonusLines(props.item))
// The rules texts mark headings with stars: "***Spells.*** While holding this staff...". Split
// into plain and bold pieces, so nothing has to be put on the page as HTML.
const paragraphs = computed(() => (props.item.description?.split(/\n+/).filter(Boolean) ?? []).map((line) =>
  line.split(/(\*{2,3}.+?\*{2,3})/).filter(Boolean).map((text) => {
    const bold = /^\*{2,3}(.+?)\*{2,3}$/.exec(text)
    return { text: bold?.[1] ?? text, bold: !!bold }
  })))
</script>

<template>
  <article class="card" :class="itemClass(item)" :aria-label="item.name">
    <header class="text-center">
      <h3 class="font-tavern text-2xl leading-tight font-bold wrap-anywhere text-(--rarity-text)">{{ item.name }}</h3>
      <p class="text-sm text-[#cdb994]">{{ itemKind(item) }}</p>
    </header>

    <div class="stage" aria-hidden="true">
      <span class="diamond"></span><span class="diamond inner"></span>
      <ItemPicture :item="item" class="size-32" />
    </div>

    <ItemTags :item="{ ...item, tags: item.tags }" class="justify-center" />
    <p v-if="item.requires_attunement && item.attunement_by" class="text-center text-xs text-[#a9cdd9]">Attunement by {{ item.attunement_by }}</p>

    <ul v-if="bonuses.length" class="flex flex-wrap justify-center gap-x-4 gap-y-1 font-bold text-shine">
      <li v-for="b in bonuses" :key="b">{{ b }}</li>
    </ul>

    <dl class="facts">
      <div v-if="owner"><dt>Owner</dt><dd class="owner">{{ owner }}</dd></div>
      <div v-for="[label, value] in facts" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
    </dl>

    <!-- Actions. Above the description, which can be very long. -->
    <slot />

    <div class="text-sm leading-relaxed text-parchment/90">
      <p v-for="(p, i) in paragraphs" :key="i" class="mb-2 last:mb-0 wrap-anywhere"><component :is="part.bold ? 'b' : 'span'" v-for="(part, n) in p" :key="n">{{ part.text }}</component></p>
      <p v-if="!paragraphs.length" class="text-center text-[#a8977b] italic">Nobody has written about this item yet.</p>
    </div>
    <p v-if="item.note" class="border-l-2 border-gold pl-3 text-sm wrap-anywhere text-[#e6d5b3] italic">{{ item.note }}</p>
    <p v-if="item.source" class="text-center text-xs text-[#a8977b]">{{ item.source }}</p>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  border: 1px solid var(--rarity);
  border-radius: 10px;
  outline: 1px solid color-mix(in srgb, var(--rarity) 40%, transparent);
  outline-offset: -7px;
  background:
    radial-gradient(at 50% 22%, color-mix(in srgb, var(--rarity-fill, var(--rarity)) 30%, transparent), transparent 58%),
    linear-gradient(180deg, #2b1c12, #17100b);
  padding: 1.4rem 1.25rem;
  color: var(--color-parchment);
  box-shadow: 0 0 22px color-mix(in srgb, var(--rarity) 22%, transparent);
}

.card.item-unique {
  background: radial-gradient(at 50% 22%, #34383e, transparent 50%), #0a0a0b;
}

.stage {
  position: relative;
  display: grid;
  height: 200px;
  place-items: center;
}
.diamond {
  position: absolute;
  width: 138px;
  height: 138px;
  border: 1px solid color-mix(in srgb, var(--rarity) 75%, transparent);
  transform: rotate(45deg);
}
.diamond.inner {
  width: 126px;
  height: 126px;
  border-color: color-mix(in srgb, var(--color-gold) 60%, transparent);
}
.stage :deep(.picture) {
  box-shadow: inset 0 0 0 3px #0d0906, inset 0 0 0 4px color-mix(in srgb, var(--rarity) 45%, transparent), 0 0 26px color-mix(in srgb, var(--rarity) 55%, transparent);
}

.facts div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid #6a553a80;
  padding: 0.2rem 0;
  font-size: 0.875rem;
}
.facts dt { color: #cdb994; }
.facts dd { font-weight: 700; text-align: right; }
.facts .owner { color: #ffb36b; }
</style>
