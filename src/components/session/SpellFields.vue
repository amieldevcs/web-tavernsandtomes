<script setup lang="ts">
import { computed, watch } from 'vue'
import NumberInput from '@/components/common/NumberInput.vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import OutcomeButtons from './OutcomeButtons.vue'
import TargetInput from './TargetInput.vue'
import { ABILITIES } from '@/lib/abilities'
import { castableSpells, durationRounds, spellDice, spellEffect, type CastableSpell } from '@/lib/checks'
import { emptyForm, toInt, type QuickLogForm } from '@/lib/quickLog'
import { emptyRoll, setRoll, splitDice } from '@/lib/rolls'
import { highestSlot } from '@/lib/spells'
import { roundsText } from '@/lib/sessionLog'
import type { Spell, Spellcasting } from '@/types/spells'

// The part of the Cast Spell log about the spell itself. Picking one of the caster's own spells
// fills in the rest: slot, attack bonus or save DC, damage or healing dice, how long it lasts. Any
// name can be typed as well (a scroll, a monster), then everything is chosen by hand.
const form = defineModel<QuickLogForm>({ required: true })
const props = defineProps<{
  spells: { casting: Spellcasting; spells: Map<number, Spell> } | null
  combat: boolean
  errors: Record<string, string>
  targets: string[]
  inputClass: string
  labelClass: string
}>()

const mine = computed<CastableSpell[]>(() => (props.spells ? castableSpells(props.spells.casting, props.spells.spells) : []))
const known = computed(() => mine.value.find((s) => s.spell.name === form.value.spellName) ?? null)

const TYPED = -2
const hint = ({ spell: s, casting, ready }: CastableSpell) =>
  [s.level ? `Level ${s.level}` : 'Cantrip', s.ritual && 'ritual', !ready && (casting.mode === 'known' ? 'not known' : 'not prepared')].filter(Boolean).join(' · ')
const options = computed<SearchOption[]>(() => [
  ...(form.value.spellName && !known.value ? [{ value: TYPED, label: form.value.spellName, hint: 'Typed' }] : []),
  ...mine.value.map((s) => ({ value: s.spell.id, label: s.spell.name, hint: hint(s) })),
])
const picked = computed<number | null>(() => known.value?.spell.id ?? (form.value.spellName ? TYPED : null))

// Everything that depends on the spell, back to empty.
function clear(name = '') {
  const { ritual, effect, versus, saveAbility, saveDc, saved, concentration, rounds, damageDice, damageType, spellLevel, outcome } = emptyForm('cast_spell')
  Object.assign(form.value, {
    ritual, effect, versus, saveAbility, saveDc, saved, concentration, rounds, damageDice, damageType, spellLevel, outcome,
    roll: emptyRoll(), damage: emptyRoll(), spellName: name,
  })
}

function pick(id: number | null) {
  if (id === picked.value) return
  clear()
  const found = mine.value.find((s) => s.spell.id === id)
  if (!found) return
  const { spell, casting } = found
  Object.assign(form.value, {
    spellName: spell.name, spellLevel: String(spell.level), effect: spellEffect(spell), concentration: spell.concentration,
    versus: spell.attack_type ? 'attack' : spell.save_ability ? 'save' : 'none',
    saveAbility: spell.save_ability ?? form.value.saveAbility, saveDc: String(casting.save_dc),
    rounds: String(durationRounds(spell) ?? ''),
    roll: setRoll(emptyRoll(), 'modifier', String(casting.attack_bonus)),
  })
  fillDice()
}

// A higher slot rolls more dice.
function fillDice() {
  if (!known.value || !props.spells) return
  const { dice, type } = spellDice(known.value.spell, props.spells.casting, known.value.casting, toInt(form.value.spellLevel) ?? known.value.spell.level)
  const split = splitDice(dice)
  form.value.damageDice = split.dice
  form.value.damageType = type
  form.value.damage = setRoll(form.value.damage, 'modifier', split.modifier === null ? '' : String(split.modifier))
}

// Only slots that exist: from the spell's own level to the highest one the caster has.
const levels = computed(() => {
  const lowest = known.value?.spell.level
  if (lowest === 0) return [0]
  const top = known.value && props.spells ? Math.max(lowest!, highestSlot(props.spells.casting)) : 9
  const list = Array.from({ length: top - (lowest ?? 0) + 1 }, (_, i) => (lowest ?? 0) + i)
  const now = toInt(form.value.spellLevel)
  return now !== null && !list.includes(now) ? [...list, now].sort((a, b) => a - b) : list
})
function setLevel(event: Event) {
  form.value.spellLevel = (event.target as HTMLSelectElement).value
  fillDice()
}

// A ritual takes 10 minutes longer, uses no slot and can't be cast at a higher level (PHB,
// "Rituals"). 10 minutes are 100 rounds, so not in a fight.
const canRitual = computed(() => !props.combat && (known.value ? known.value.spell.ritual : !!form.value.spellName))
watch(() => form.value.ritual, (on) => {
  if (!on || !known.value) return
  form.value.spellLevel = String(known.value.spell.level)
  fillDice()
})

const rounds = computed(() => toInt(form.value.rounds))
const halfOnSave = computed(() => known.value?.spell.save_success === 'half')

const EFFECTS = [['damage', 'Damage'], ['healing', 'Healing'], ['buff', 'Buff'], ['other', 'Something else']] as const
const VERSUS = [['none', 'Always works'], ['attack', 'Attack roll'], ['save', 'Target saves']] as const

defineExpose({ clear }) // another caster knows other spells
</script>

<template>
  <div class="min-w-0 grow basis-64">
    <label for="ql-spell" :class="labelClass">Spell</label>
    <div class="flex">
      <SearchSelect
        id="ql-spell" :model-value="picked" :options="options" creatable create-hint="Not on the sheet" class="min-w-0 flex-1" placeholder="Search or type a spell"
        empty-text="Type the name of the spell" :invalid="!!errors.spell" :input-class="`${inputClass} rounded-r-none border-gold pe-6`" @update:model-value="pick" @create="clear"
      />
      <select :value="form.spellLevel" aria-label="Slot level" :disabled="form.ritual" class="w-24 shrink-0 rounded-r border border-l-0 border-gold bg-parchment/90 py-1.5 ps-2 pe-6 text-sm text-ink disabled:opacity-60" @change="setLevel">
        <option value="">Level</option>
        <option v-for="l in levels" :key="l" :value="String(l)">{{ l ? `Level ${l}` : 'Cantrip' }}</option>
      </select>
    </div>
    <label v-if="canRitual" class="mt-1 flex items-center gap-1.5 text-xs text-cream">
      <input v-model="form.ritual" type="checkbox" class="accent-gold" /> As a ritual: 10 minutes longer, no spell slot
    </label>
    <p v-if="errors.spell" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.spell }}</p>
  </div>

  <div class="min-w-0 grow basis-64">
    <span :class="labelClass">What it does</span>
    <div class="flex">
      <select v-model="form.effect" aria-label="What the spell does" class="min-w-0 flex-1 rounded-l border border-gold bg-parchment/90 py-1.5 ps-2 pe-6 text-sm text-ink">
        <option v-for="[value, label] in EFFECTS" :key="value" :value="value">{{ label }}</option>
      </select>
      <select v-model="form.versus" aria-label="What decides if it works" class="min-w-0 flex-1 rounded-r border border-l-0 border-gold bg-parchment/90 py-1.5 ps-2 pe-6 text-sm text-ink">
        <option v-for="[value, label] in VERSUS" :key="value" :value="value">{{ label }}</option>
      </select>
    </div>
  </div>

  <div class="min-w-0 grow basis-64">
    <label for="ql-target" :class="labelClass">{{ form.effect === 'buff' || form.effect === 'healing' ? 'On' : 'Target' }}</label>
    <TargetInput id="ql-target" v-model="form.target" :names="targets" :input-class="[inputClass, errors.target ? 'border-red' : 'border-gold']" placeholder="One or more, with commas" />
    <p v-if="errors.target" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.target }}</p>
  </div>

  <div v-if="form.versus === 'save'" class="min-w-0 grow basis-60">
    <span :class="labelClass">Target’s save</span>
    <div class="flex items-stretch">
      <select v-model="form.saveAbility" aria-label="Ability" class="min-w-0 flex-1 rounded-l border border-gold bg-parchment/90 py-1.5 ps-2 pe-5 text-sm text-ink">
        <option v-for="a in ABILITIES" :key="a.key" :value="a.key">{{ a.key.toUpperCase() }}</option>
      </select>
      <span class="grid shrink-0 place-items-center border-y border-gold bg-leather/60 px-1.5 text-xs font-bold text-cream" aria-hidden="true">DC</span>
      <NumberInput v-model="form.saveDc" aria-label="Save DC" class="w-12 border border-l-0 border-gold bg-parchment/90 px-1 text-center text-sm text-ink" />
      <OutcomeButtons v-model="form.saved" label="Did the target save?" pass="The target saved" fail="The target failed" />
    </div>
    <p v-if="halfOnSave && form.saved === 'pass'" class="mt-1 text-xs text-cream">Saved: half the damage. Log what the target really took.</p>
    <p v-if="errors.save" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.save }}</p>
  </div>

  <div v-if="!(form.versus === 'attack' && form.outcome === 'fail')" class="min-w-0 grow basis-60">
    <label for="ql-rounds" :class="labelClass">Lasts</label>
    <div class="flex items-stretch">
      <NumberInput id="ql-rounds" v-model="form.rounds" placeholder="–" class="w-16 rounded-l border border-gold bg-parchment/90 px-1 py-1.5 text-center text-sm text-ink" />
      <span class="grid place-items-center rounded-r border border-l-0 border-gold bg-leather/60 px-2 text-xs text-cream">rounds{{ rounds && rounds >= 10 ? ` = ${roundsText(rounds)}` : '' }}</span>
      <label class="ms-3 flex items-center gap-1.5 text-xs text-cream"><input v-model="form.concentration" type="checkbox" class="accent-gold" /> Concentration</label>
    </div>
    <p v-if="errors.duration" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.duration }}</p>
  </div>
</template>
