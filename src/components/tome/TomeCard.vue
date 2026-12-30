<script setup lang="ts">
// A card from the tome, for an item or a spell: name, picture in a diamond, facts, what you can
// do, and the text. The parent adds the class that sets its colour (.item-rare, .spell-evocation).
defineProps<{
  name: string
  kind: string // "Rare Weapon"
  facts: [label: string, value: string][]
  source?: string | null
}>()
</script>

<template>
  <article class="card" :aria-label="name">
    <header class="text-center">
      <h3 class="font-tavern text-2xl leading-tight font-bold wrap-anywhere text-(--rarity-text)">{{ name }}</h3>
      <p class="text-sm text-[#cdb994]">{{ kind }}</p>
    </header>

    <div class="stage" aria-hidden="true">
      <span class="diamond"></span><span class="diamond inner"></span>
      <slot name="picture" />
    </div>

    <slot name="tags" />

    <dl class="facts">
      <slot name="facts" />
      <div v-for="[label, value] in facts" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
    </dl>

    <!-- Actions. Above the text, which can be very long. -->
    <slot />
    <slot name="text" />
    <p v-if="source" class="text-center text-xs text-[#a8977b]">{{ source }}</p>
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

.facts > :deep(div) {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  border-bottom: 1px solid #6a553a80;
  padding: 0.2rem 0;
  font-size: 0.875rem;
}
.facts :deep(dt) { color: #cdb994; }
.facts :deep(dt) { flex: none; }
.facts :deep(dd) { font-weight: 700; overflow-wrap: anywhere; text-align: right; }
</style>
