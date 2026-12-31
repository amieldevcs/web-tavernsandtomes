<script setup lang="ts">
import { computed, ref } from 'vue'
import SpellSlot from './SpellSlot.vue'
import type { SpellSlots, Spellcasting } from '@/types/spells'

// The spell slots of a character. Stays below the header while the spells scroll by; the page sets
// --slots-top, because the header has another height on each screen.
const props = defineProps<{ all: Spellcasting; editable?: boolean }>()
const emit = defineEmits<{ spend: [level: number, pact: boolean, used: number]; restore: [] }>()

// Grouped for the slots: the shared ones, and the Warlock's own.
const slots = computed(() => [
  ...props.all.slots.map((s) => ({ ...s, pact: false })),
  ...(props.all.pact_slots ? [{ ...props.all.pact_slots, pact: true }] : []),
])
type Slots = SpellSlots & { pact: boolean }
const anyUsed = computed(() => slots.value.some((s) => s.used > 0))

// Which runes are dull. Only the number is saved, so this remembers which ones were clicked; after
// a refresh the last ones of each level are dull.
const clicked = ref<Record<string, number[]>>({})
const keyOf = (s: Slots) => `${s.level}${s.pact ? 'p' : ''}`
function dull(s: Slots): number[] {
  const list = (clicked.value[keyOf(s)] ?? []).filter((n) => n <= s.total).slice(0, s.used)
  for (let n = s.total; list.length < s.used; n--) if (!list.includes(n)) list.push(n)
  return list
}
function toggle(s: Slots, n: number) {
  const now = dull(s)
  const next = now.includes(n) ? now.filter((x) => x !== n) : [...now, n]
  clicked.value[keyOf(s)] = next
  emit('spend', s.level, s.pact, next.length)
}
const slotLabel = (s: Slots, n: number) => `${dull(s).includes(n) ? 'Restore' : 'Use'} a level ${s.level} ${s.pact ? 'pact ' : ''}slot`
</script>

<template>
  <section class="slots" aria-label="Spell slots">
    <div class="flex items-center justify-between gap-3">
      <h3>Spell Slots</h3>
      <button v-if="editable && anyUsed" type="button" class="restore" @click="emit('restore')">Restore all</button>
    </div>
    <ul v-if="slots.length" class="levels">
      <li v-for="s in slots" :key="`${s.level}${s.pact}`" :class="{ pact: s.pact }" :aria-label="`${s.pact ? 'Pact Magic, level' : 'Level'} ${s.level}: ${s.total - s.used} of ${s.total} slots left`">
        <span class="name">{{ s.pact ? 'Pact' : '' }}<span class="word">{{ s.pact ? ', level' : 'Level' }}</span> {{ s.level }}</span>
        <span class="runes">
          <SpellSlot v-for="n in s.total" :key="n" :lit="!dull(s).includes(n)" :label="slotLabel(s, n)" :disabled="!editable" @use="toggle(s, n)" />
        </span>
      </li>
    </ul>
    <p v-else class="how">None yet</p>
  </section>
</template>

<style scoped>
/* z-index: over the rows and tabs, under the header (20). */
.slots {
  --rune: #35c5f5;
  position: sticky;
  top: var(--slots-top, 5.5rem);
  z-index: 10;
  border: 1px solid var(--color-gold);
  border-radius: 6px;
  background: linear-gradient(100deg, #4a3020, #1e140d);
  box-shadow: 0 8px 18px #0009;
  padding: 0.6rem 1rem 0.7rem;
  color: var(--color-parchment);
  transition: top 0.3s;
}
h3 { font-family: var(--font-tavern); color: var(--color-shine); }
.levels { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; margin-top: 0.25rem; }
.levels > li { flex: none; }
.name { font-size: 0.75rem; color: #cdb994; }
.runes { display: flex; gap: 0.5rem; margin-top: 0.375rem; }
/* Phones, tablets and low windows: the level stands beside its flames. That is low enough to show
   every level, also the nine of a high-level caster, without covering the list. */
@media (max-width: 1279.98px), (max-height: 639.98px) {
  .levels { gap: 0.5rem 1.25rem; margin-top: 0.4rem; }
  .levels > li { display: flex; align-items: center; gap: 0.5rem; }
  .runes { gap: 0.4rem; margin: 0; }
  .runes :deep(.rune) { width: 1.8rem; height: 1.8rem; }
}
@media (max-width: 767.98px) {
  .slots { padding: 0.5rem 0.75rem 0.65rem; }
  .levels { gap: 0.45rem 0.9rem; }
  .levels > li { gap: 0.4rem; }
  .name { font-family: var(--font-tavern); font-size: 1rem; line-height: 1; color: var(--color-shine); }
  .word { display: none; }
  .runes { gap: 0.3rem; }
  .runes :deep(.rune) { width: 1.6rem; height: 1.6rem; }
}
/* A phone on its side: the header and the slots together would leave no room for the list. */
@media (max-height: 479.98px) {
  .slots { position: static; }
}
.how { font-size: 0.75rem; color: #cdb994; }
.pact { --rune: #b45cff; }
.restore { font-size: 0.75rem; color: #cdb994; text-decoration: underline; cursor: pointer; }
.restore:hover, .restore:focus-visible { color: var(--color-shine); }
</style>
