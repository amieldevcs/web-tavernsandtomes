<script setup lang="ts">
import { computed, watch } from 'vue'
import OutcomeButtons from './OutcomeButtons.vue'
import RollInput from './RollInput.vue'
import { useSheets } from '@/composables/useSheets'
import type { Fighter } from '@/composables/useFighters'
import { outcomeAgainst, purposeModifier } from '@/lib/checks'
import type { GroupRow, QuickLogForm } from '@/lib/quickLog'
import { emptyRoll, setRoll, type RollFields } from '@/lib/rolls'

// Everybody rolls for the same thing: one row each, with the modifier from their sheet. With a DC
// the ✓ and ✗ follow from the total; without one the DM clicks them.
const form = defineModel<QuickLogForm>({ required: true })
const props = defineProps<{ people: Fighter[]; editing: boolean }>()
const { sheet } = useSheets()

const has = (name: string) => form.value.group.some((r) => r.name === name)
const others = computed(() => props.people.filter((p) => !has(p.name)))
const personOf = (name: string) => props.people.find((p) => p.name === name)

const add = (p: Fighter) => form.value.group.push({ name: p.name, roll: emptyRoll(), outcome: '' })
const remove = (index: number) => form.value.group.splice(index, 1)

// A new roll starts with everybody at the table; enemies are added with a click.
watch(() => [props.people.length, form.value] as const, () => {
  if (!props.editing && !form.value.group.length) props.people.filter((p) => !p.isEnemy && !p.absent).forEach(add)
}, { immediate: true })

// Modifiers from the sheets: only where nobody typed one, and never in a line being edited.
const filled = new Map<string, string>()
const modifiers = computed(() => form.value.group.map((r) => {
  const c = sheet(personOf(r.name)?.characterId)
  return c && form.value.purpose ? purposeModifier(c, form.value.purpose) : null
}))
watch(modifiers, (list) => {
  if (props.editing) return
  form.value.group.forEach((row, i) => {
    const next = list[i] == null ? '' : String(list[i])
    if (row.roll.modifier !== '' && row.roll.modifier !== filled.get(row.name)) return
    filled.set(row.name, next)
    if (row.roll.modifier !== next) roll(row, setRoll(row.roll, 'modifier', next))
  })
}, { immediate: true })

function roll(row: GroupRow, value: RollFields) {
  row.roll = value
  row.outcome = outcomeAgainst(value, form.value.dc) || row.outcome
}
watch(() => form.value.dc, (dc) => form.value.group.forEach((r) => (r.outcome = outcomeAgainst(r.roll, dc) || r.outcome)))

// The dice are read out around the table, so Tab goes from die to die: the modifier and the total
// fill themselves in. The arrow keys still reach the other boxes of a row.
function onKey(e: KeyboardEvent) {
  const list = e.currentTarget as HTMLElement
  const from = e.target as HTMLElement
  const go = (to?: HTMLElement) => {
    if (!to) return
    e.preventDefault()
    to.focus()
    if (to instanceof HTMLInputElement) to.select()
  }
  if (e.key === 'Tab') {
    const dice = [...list.querySelectorAll<HTMLInputElement>('input[aria-label$=": rolled"]')]
    const at = dice.indexOf(from as HTMLInputElement)
    if (at < 0) return
    // After the last die the browser goes on from the end of the list.
    if (!e.shiftKey && at === dice.length - 1) [...list.querySelectorAll('button')].at(-1)?.focus()
    else go(dice[at + (e.shiftKey ? -1 : 1)])
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const right = e.key === 'ArrowRight'
    if (from instanceof HTMLInputElement) {
      const { selectionStart: start, selectionEnd: end, value } = from
      const all = start === 0 && end === value.length
      if (!all && (start !== end || start !== (right ? value.length : 0))) return // moving inside the box
    }
    const boxes = [...(from.closest('li')?.querySelectorAll<HTMLElement>('input, button') ?? [])]
    go(boxes[boxes.indexOf(from) + (right ? 1 : -1)])
  }
}
</script>

<template>
  <div>
    <ul class="grid grid-cols-1 gap-x-5 gap-y-1.5 xl:grid-cols-2" @keydown="onKey">
      <li v-for="(row, i) in form.group" :key="row.name" class="flex items-center gap-2">
        <span class="w-24 shrink-0 truncate text-sm font-bold text-cream">{{ row.name }}</span>
        <RollInput :model-value="row.roll" :label="row.name" rolled="d20" compact class="flex-1" @update:model-value="roll(row, $event)">
          <OutcomeButtons v-model="row.outcome" :label="`${row.name}: passed or failed`" />
        </RollInput>
        <button type="button" class="px-1 text-cream hover:text-red" :aria-label="`${row.name} doesn’t roll`" @click="remove(i)">×</button>
      </li>
    </ul>
    <p class="mt-1 text-xs text-cream">No roll = not part of it. Tab goes to the next character, ← and → to the other boxes.</p>
    <div v-if="others.length" class="mt-2 flex flex-wrap gap-1" role="group" aria-label="Who else rolls">
      <button
        v-for="p in others" :key="p.name" type="button" class="cursor-pointer rounded-full border border-gold/60 bg-leather/60 px-2 text-xs leading-5 text-cream hover:border-shine focus-visible:outline-2 focus-visible:outline-gold"
        @click="add(p)"
      >+ {{ p.name }}</button>
    </div>
  </div>
</template>
