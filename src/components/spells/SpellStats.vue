<script setup lang="ts">
import { computed, ref } from 'vue'
import { ABILITIES, formatModifier } from '@/lib/abilities'
import SpellSlot from './SpellSlot.vue'
import type { ClassCasting, SpellSlots, Spellcasting } from '@/types/spells'

// The numbers of a caster: save DC and attack with how they're made up, how many spells, and slots.
const props = defineProps<{ casting: ClassCasting; all: Spellcasting; editable?: boolean }>()
const emit = defineEmits<{ spend: [level: number, pact: boolean, used: number]; restore: [] }>()

const ability = computed(() => ABILITIES.find((a) => a.key === props.casting.ability)?.label ?? '')
const parts = computed(() => {
  const { proficiency_bonus: prof, ability_modifier: mod } = props.casting
  return `${prof} proficiency ${mod < 0 ? '−' : '+'} ${Math.abs(mod)} ${ability.value}`
})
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
  <section class="stats" aria-label="Spellcasting">
    <div class="stat">
      <h3>Spell Save DC</h3>
      <p class="number">{{ casting.save_dc }}</p>
      <p class="how">8 + {{ parts }}</p>
    </div>
    <div class="stat">
      <h3>Spell Attack</h3>
      <p class="number">{{ formatModifier(casting.attack_bonus) }}</p>
      <p class="how">{{ parts }}</p>
    </div>

    <dl class="stat grow">
      <div v-for="l in casting.limits" :key="l.key" class="limit" :class="{ full: l.max !== null && l.used === l.max, over: l.max !== null && l.used > l.max }">
        <dt>{{ l.label }}</dt><dd>{{ l.used }}<template v-if="l.max !== null"> / {{ l.max }}</template></dd>
      </div>
      <div v-if="casting.gained.length" class="limit"><dt>Always prepared</dt><dd>{{ casting.gained.length }}</dd></div>
    </dl>

    <div class="stat slots">
      <div class="flex items-center justify-between gap-3">
        <h3>Spell Slots</h3>
        <button v-if="editable && anyUsed" type="button" class="restore" @click="emit('restore')">Restore all</button>
      </div>
      <ul v-if="slots.length" class="mt-1 flex flex-wrap gap-x-5 gap-y-2">
        <li v-for="s in slots" :key="`${s.level}${s.pact}`" :class="{ pact: s.pact }" :aria-label="`${s.pact ? 'Pact Magic, level' : 'Level'} ${s.level}: ${s.total - s.used} of ${s.total} slots left`">
          <span class="text-xs text-[#cdb994]">{{ s.pact ? `Pact, level ${s.level}` : `Level ${s.level}` }}</span>
          <span class="mt-1.5 flex gap-2">
            <SpellSlot v-for="n in s.total" :key="n" :lit="!dull(s).includes(n)" :label="slotLabel(s, n)" :disabled="!editable" @use="toggle(s, n)" />
          </span>
        </li>
      </ul>
      <p v-else class="how">None yet</p>
    </div>
  </section>
</template>

<style scoped>
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem 0;
  border: 1px solid var(--color-gold);
  border-radius: 6px;
  background: linear-gradient(100deg, #4a3020, #1e140d);
  padding: 0.8rem 0.2rem;
  color: var(--color-parchment);
}
/* Stays below the header while the spells scroll by. Not on a phone or a narrow, low window:
   there the parts stack up and would cover most of the list. z-index: over the rows and tabs, under
   the header (20). */
@media (min-width: 1280px), (min-width: 768px) and (min-height: 640px) {
  .stats { position: sticky; top: 5.5rem; z-index: 10; box-shadow: 0 8px 18px #0009; }
}
.stat { min-width: 11rem; padding: 0 1rem; }
.stat.grow { flex: 1 1 15rem; }
.stat.slots { --rune: #35c5f5; flex: 1 1 22rem; }
.stat + .stat { border-left: 1px solid #ca901155; }
h3 { font-family: var(--font-tavern); color: var(--color-shine); }
.number { font-family: var(--font-tavern); font-size: 2.1rem; line-height: 1.1; }
.how { font-size: 0.75rem; color: #cdb994; }
.limit { display: flex; justify-content: space-between; gap: 1rem; font-size: 0.875rem; }
.limit dt { color: #cdb994; }
.limit dd { font-weight: 700; white-space: nowrap; }
.limit.full dd { color: var(--color-shine); }
.limit.over dd { color: #ff9d92; }
.pact { --rune: #b45cff; }
.restore { font-size: 0.75rem; color: #cdb994; text-decoration: underline; cursor: pointer; }
.restore:hover, .restore:focus-visible { color: var(--color-shine); }
</style>
