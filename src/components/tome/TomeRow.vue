<script setup lang="ts">
// One line of a list on dark leather; clicking it opens the card. The parent adds the class that
// sets its colour. #end is for a button of its own, beside the part that opens.
// ready puts a bright edge on the left: this one can be used right now (a prepared spell).
// Lists that pass it, true or false, keep room for that edge in every row; others leave it out.
withDefaults(defineProps<{ selected?: boolean; compact?: boolean; ready?: boolean }>(), { ready: undefined })
defineEmits<{ open: [] }>()
</script>

<template>
  <div class="row item-leather" :class="{ compact, selected, ready, 'has-edge': ready !== undefined }">
    <button type="button" class="open" :aria-pressed="selected" @click="$emit('open')"><slot /></button>
    <slot name="end" />
  </div>
</template>

<style scoped>
.row {
  position: relative;
  display: flex;
  align-items: center;
  border-radius: 4px;
  transition: box-shadow 0.18s, border-color 0.18s;
}
/* Drawn on top instead of a real border-left, so the row doesn't move when it appears. It grows
   from the middle, in the mint of the "Prepared" tag and not in the colour of the school. */
.row::before {
  content: '';
  position: absolute;
  inset: -1px auto -1px -1px;
  width: 5px;
  border-radius: 4px 0 0 4px;
  background: #55f4c7;
  box-shadow: 0 0 10px #55f4c799;
  opacity: 0;
  transform: scaleY(0);
  transition: transform 0.25s ease-out, opacity 0.25s;
  pointer-events: none;
}
.row.ready::before { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .row::before { transition: none; }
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
/* The edge covers 4px inside the row, then 10px of space. Also without the edge, so the pictures
   stay in one line and don't jump when a spell is prepared. */
.has-edge .open { padding-left: 14px; }
.compact .open { gap: 0.6rem; padding: 0.3rem 0.6rem 0.3rem 0.3rem; }
.row:hover,
.row.selected {
  border-color: var(--rarity);
  box-shadow: 0 0 5px color-mix(in srgb, var(--rarity) 70%, transparent), 0 0 18px color-mix(in srgb, var(--rarity) 30%, transparent);
}
.open:focus-visible { border-radius: 4px; outline: 2px solid var(--color-shine); outline-offset: 2px; }
</style>
