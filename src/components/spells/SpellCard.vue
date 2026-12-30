<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { faBookOpen, faFeather, faMoon, faTrash, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons'
import TomeActions, { type TomeAction } from '@/components/tome/TomeActions.vue'
import TomeCard from '@/components/tome/TomeCard.vue'
import TomePicture from '@/components/tome/TomePicture.vue'
import TomeText from '@/components/tome/TomeText.vue'
import SpellTags from './SpellTags.vue'
import {
  SCHOOL_ICONS, castingTime, componentsText, damageText, durationText, rollText, slotChoices, spellClass, spellKind,
  type Caster, type SpellAction, type SpellStatus,
} from '@/lib/spells'
import type { ClassCasting, Spell } from '@/types/spells'

// Everything about one spell, with the numbers of the character who casts it.
const props = defineProps<{ spell: Spell; casting: ClassCasting; caster: Caster; status: SpellStatus; actions: SpellAction[]; saving?: boolean }>()
const emit = defineEmits<{ act: [SpellAction] }>()

// Which slot it's cast with, for the damage. A Warlock always casts with the highest.
const slots = computed(() => slotChoices(props.spell, props.caster))
const slot = ref(0)
watch(() => props.spell.id, () => {
  slot.value = props.casting.caster_type === 'pact' && props.spell.level <= props.caster.maxSlot ? props.caster.maxSlot : props.spell.level
}, { immediate: true })

const damage = computed(() => damageText(props.spell, props.caster, slot.value))
const facts = computed(() => {
  const { spell } = props
  const roll = rollText(spell, props.casting)
  const rows: [string, string | null][] = [
    ['School', spell.school], ['Casting Time', castingTime(spell)], ['Range', spell.range],
    ['Components', componentsText(spell)], ['Materials', spell.material], ['Duration', durationText(spell)],
    ['Attack', roll.attack], ['Saving Throw', roll.save],
    ['Class', spell.classes.join(', ')], ['Subclass', spell.subclasses.join(', ')],
  ]
  return rows.filter((r): r is [string, string] => !!r[1])
})

const LOOKS: Record<string, Pick<TomeAction, 'icon' | 'color'>> = {
  learn: { icon: faBookOpen, color: 'green' }, write: { icon: faFeather, color: 'green' }, prepare: { icon: faWandMagicSparkles, color: 'shine' },
  unprepare: { icon: faMoon, color: 'orange' }, drop: { icon: faTrash, color: 'red' },
}
const groups = computed(() => (props.actions.length
  ? [{ label: 'Use this spell', actions: props.actions.map((a): TomeAction => ({ ...LOOKS[a.key]!, key: a.key, label: a.label, run: () => emit('act', a) })) }]
  : []))
</script>

<template>
  <TomeCard :name="spell.name" :kind="spellKind(spell)" :facts="facts" :source="spell.source" :class="spellClass(spell)">
    <template #picture><TomePicture :icon="SCHOOL_ICONS[spell.school]" class="size-32" /></template>
    <template #tags><SpellTags :spell="spell" :status="status" class="justify-center" /></template>

    <template v-if="damage" #facts>
      <div class="flex-wrap">
        <dt>Damage &amp; Healing</dt>
        <dd class="text-shine">{{ damage }}</dd>
      </div>
      <div v-if="slots.length > 1" class="flex-wrap">
        <dt>Cast with a slot of level</dt>
        <dd class="flex flex-wrap justify-end gap-1" role="group" aria-label="Slot level">
          <button v-for="n in slots" :key="n" type="button" class="slot" :aria-pressed="slot === n" :aria-label="`Level ${n}`" @click="slot = n">{{ n }}</button>
        </dd>
      </div>
    </template>

    <TomeActions :groups="groups" :disabled="saving" />

    <template #text>
      <TomeText :text="spell.description" />
      <div v-if="spell.higher_level">
        <h4 class="font-tavern text-shine">At higher levels</h4>
        <TomeText :text="spell.higher_level" />
      </div>
    </template>
  </TomeCard>
</template>

<style scoped>
.slot {
  width: 1.45rem;
  height: 1.45rem;
  border: 1px solid #6a553a;
  border-radius: 3px;
  color: #cdb994;
  font-size: 0.8rem;
  cursor: pointer;
}
.slot:hover, .slot[aria-pressed='true'] { border-color: var(--color-gold); background: #5a3a22; color: var(--color-shine); }
.slot:focus-visible { outline: 2px solid var(--color-shine); outline-offset: 1px; }
</style>
