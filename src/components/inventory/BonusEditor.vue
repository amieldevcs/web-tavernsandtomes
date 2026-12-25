<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons'
import { BONUS_GROUPS, BONUS_LABELS, isRemovedDrawback } from '@/lib/items'
import type { BonusRow } from '@/lib/itemForm'

// What an item adds: +1 AC, Strength at least 19... One row per bonus, as many as you like.
const rows = defineModel<BonusRow[]>({ required: true })

const TYPES: Record<BonusRow['type'], string> = { add: 'plus', set: 'becomes', at_least: 'at least' }

const add = () => { rows.value = [...rows.value, { target: 'ac', type: 'add', value: 1 }] }
const remove = (index: number) => { rows.value = rows.value.filter((_, i) => i !== index) }
</script>

<template>
  <fieldset>
    <legend class="tome-label">Bonuses</legend>
    <div v-for="(row, i) in rows" :key="i" class="mb-2 flex flex-wrap items-center gap-2">
      <select v-model="row.target" :aria-label="`Bonus ${i + 1}: what it changes`" class="tome-input min-w-40 flex-1">
        <!-- Armor without its drawbacks (Mithral) comes from the rules data. Keep it, but don't offer it. -->
        <option v-if="isRemovedDrawback(row.target)" :value="row.target">No {{ BONUS_LABELS[row.target] }}</option>
        <optgroup v-for="g in BONUS_GROUPS" :key="g.label" :label="g.label">
          <option v-for="target in g.targets" :key="target" :value="target">{{ BONUS_LABELS[target] }}</option>
        </optgroup>
      </select>
      <template v-if="!isRemovedDrawback(row.target)">
        <select v-model="row.type" :aria-label="`Bonus ${i + 1}: how`" class="tome-input !w-28">
          <option v-for="(label, key) in TYPES" :key="key" :value="key">{{ label }}</option>
        </select>
        <input v-model="row.value" type="number" step="1" :aria-label="`Bonus ${i + 1}: number`" class="tome-input !w-20" />
      </template>
      <button type="button" class="bin" :aria-label="`Remove bonus ${i + 1}`" title="Remove" @click="remove(i)"><FontAwesomeIcon :icon="faTrash" /></button>
    </div>
    <button type="button" class="add" @click="add"><FontAwesomeIcon :icon="faPlus" /> Add a bonus</button>
  </fieldset>
</template>

<style scoped>
.bin { padding: 0.4rem; color: #ff9d92; cursor: pointer; }
.bin:hover { color: var(--color-red); }
.add {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px dashed var(--color-gold);
  border-radius: 4px;
  padding: 0.35rem 0.75rem;
  color: var(--color-shine);
  font-size: 0.875rem;
  cursor: pointer;
}
.add:hover { background: #ca901126; }
.bin:focus-visible, .add:focus-visible { outline: 2px solid var(--color-gold); }
</style>
