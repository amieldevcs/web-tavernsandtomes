<script setup lang="ts">
import { computed } from 'vue'
import { ABILITIES, formatModifier } from '@/lib/abilities'
import type { ClassCasting } from '@/types/spells'

// The numbers of a caster in one row: save DC and attack with how they're made up, and how many spells.
const props = defineProps<{ casting: ClassCasting }>()

const ability = computed(() => ABILITIES.find((a) => a.key === props.casting.ability)?.label ?? '')
const parts = computed(() => {
  const { proficiency_bonus: prof, ability_modifier: mod } = props.casting
  return `${prof} proficiency ${mod < 0 ? '−' : '+'} ${Math.abs(mod)} ${ability.value}`
})
// The spells prepared (or known) are the big number; cantrips and the spellbook go below it.
const main = computed(() => props.casting.limits.find((l) => l.key === 'spells'))
const others = computed(() => props.casting.limits.filter((l) => l !== main.value))
const stateOf = (l: ClassCasting['limits'][number]) => ({ full: l.max !== null && l.used === l.max, over: l.max !== null && l.used > l.max })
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
    <div class="stat">
      <template v-if="main">
        <h3>{{ main.label }}</h3>
        <p class="number" :class="stateOf(main)">{{ main.used }}<small v-if="main.max !== null"> / {{ main.max }}</small></p>
      </template>
      <dl class="how">
        <div v-for="l in others" :key="l.key" class="limit" :class="stateOf(l)">
          <dt>{{ l.label }}</dt><dd>{{ l.used }}<template v-if="l.max !== null"> / {{ l.max }}</template></dd>
        </div>
        <div v-if="casting.gained.length" class="limit"><dt>Always prepared</dt><dd>{{ casting.gained.length }}</dd></div>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--color-gold);
  border-radius: 6px;
  background: linear-gradient(100deg, #4a3020, #1e140d);
  padding: 0.8rem 0.2rem;
  color: var(--color-parchment);
}
.stat { padding: 0 1rem; }
.stat + .stat { border-left: 1px solid #ca901155; }
h3 { font-family: var(--font-tavern); color: var(--color-shine); text-transform: capitalize; }
.number { font-family: var(--font-tavern); font-size: 2.1rem; line-height: 1.1; }
.number small { font-size: 1.25rem; color: #cdb994; }
.how { font-size: 0.75rem; color: #cdb994; }
.limit { display: flex; flex-wrap: wrap; column-gap: 0.5rem; }
.limit dd { font-weight: 700; white-space: nowrap; color: var(--color-parchment); }
.limit.full dd { color: var(--color-shine); }
.over, .limit.over dd { color: #ff9d92; }
@media (max-width: 767.98px) {
  .stat { padding: 0 0.6rem; }
  h3 { font-size: 0.875rem; line-height: 1.2; }
  .number { font-size: 1.7rem; }
  .number small { font-size: 1rem; }
}
</style>
