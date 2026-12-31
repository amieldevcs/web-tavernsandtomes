<script setup lang="ts">
import { ref } from 'vue'
import SpellSlot from './SpellSlot.vue'
import { levelLabel, type LevelSlots } from '@/lib/spells'

// The title of a spell level with its slots beside it: "3rd level 6 ---- (flames)". Clicking it goes
// to the first spell of the level. sticky: it stays on the screen, where the page puts it with
// --title-top; --title-height is fixed, so the page can stack several.
defineProps<{ level: number; count: number; slots: LevelSlots[]; editable?: boolean; sticky?: boolean }>()
const emit = defineEmits<{ spend: [level: number, pact: boolean, used: number]; go: [] }>()

// Which flames are out. Only the number is saved, so this remembers which ones were clicked; after
// a refresh the last ones are out.
const clicked = ref<{ shared: number[]; pact: number[] }>({ shared: [], pact: [] })
const kindOf = (s: LevelSlots) => (s.pact ? 'pact' : 'shared')
function dull(s: LevelSlots): number[] {
  const list = clicked.value[kindOf(s)].filter((n) => n <= s.total).slice(0, s.used)
  for (let n = s.total; list.length < s.used; n--) if (!list.includes(n)) list.push(n)
  return list
}
function toggle(s: LevelSlots, n: number) {
  const now = dull(s)
  const next = now.includes(n) ? now.filter((x) => x !== n) : [...now, n]
  clicked.value[kindOf(s)] = next
  emit('spend', s.level, s.pact, next.length)
}
const slotLabel = (s: LevelSlots, n: number) => `${dull(s).includes(n) ? 'Restore' : 'Use'} a level ${s.level} ${s.pact ? 'pact ' : ''}slot`
</script>

<template>
  <div class="level" :class="{ sticky }">
    <h3><button type="button" class="tome-heading" :title="`Go to ${levelLabel(level)}`" @click="emit('go')">{{ levelLabel(level) }} <small>{{ count }}</small></button></h3>
    <div v-if="slots.length" class="slots">
      <span v-for="s in slots" :key="kindOf(s)" class="runes" :class="{ pact: s.pact }" role="group" :aria-label="`${s.pact ? 'Pact slots' : 'Spell slots'}: ${s.total - s.used} of ${s.total} left`">
        <span v-if="s.pact" class="name" aria-hidden="true">Pact</span>
        <SpellSlot v-for="n in s.total" :key="n" :lit="!dull(s).includes(n)" :label="slotLabel(s, n)" :disabled="!editable" @use="toggle(s, n)" />
      </span>
    </div>
  </div>
</template>

<style scoped>
/* A solid background, and a bit wider than the rows, so they disappear behind it with their glow.
   z-index: over the rows, under the header (20). */
.level {
  --rune: #35c5f5;
  display: flex;
  height: var(--title-height, 40px);
  align-items: center;
  gap: 0.8rem;
  margin: 0.6rem -0.5rem 0.4rem;
  border-bottom: 1px solid #ca901166;
  background: linear-gradient(180deg, #38241a, #2a1b13);
  padding: 0 0.7rem;
}
.level.sticky { position: sticky; top: var(--title-top, 5rem); z-index: 10; box-shadow: 0 6px 12px -4px #0009; transition: top 0.3s; }
h3 { min-width: 0; height: 100%; flex: 1; }
.level .tome-heading { width: 100%; height: 100%; margin: 0; white-space: nowrap; cursor: pointer; }
.tome-heading:hover { color: #fff; }
.tome-heading:focus-visible { outline: 2px solid var(--color-shine); outline-offset: -2px; }
.slots { display: flex; gap: 1rem; }
.runes { display: flex; align-items: center; gap: 0.45rem; }
.runes :deep(.rune) { width: 1.75rem; height: 1.75rem; }
.pact { --rune: #b45cff; }
.name { font-size: 0.75rem; color: #d0a6ff; }
@media (max-width: 743.98px) {
  .level { gap: 0.6rem; margin-inline: -0.3rem; padding-inline: 0.5rem; }
  .slots { gap: 0.6rem; }
  .runes { gap: 0.35rem; }
  .runes :deep(.rune) { width: 1.55rem; height: 1.55rem; }
  .name { display: none; } /* no room beside both kinds; the purple tells them apart */
}
@media (prefers-reduced-motion: reduce) {
  .level.sticky { transition: none; }
}
</style>
