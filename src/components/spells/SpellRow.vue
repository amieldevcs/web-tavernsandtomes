<script setup lang="ts">
import { computed } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons'
import TomePicture from '@/components/tome/TomePicture.vue'
import TomeRow from '@/components/tome/TomeRow.vue'
import SpellTags from './SpellTags.vue'
import { SCHOOL_ICONS, castingTime, damageText, spellClass, type Caster, type SpellAction, type SpellStatus } from '@/lib/spells'
import type { Spell } from '@/types/spells'

// One spell in a list: what you need to choose it in a fight. The rest is on the card.
const props = defineProps<{
  spell: Spell
  caster: Caster
  status: SpellStatus
  selected?: boolean
  note?: string // "From level 3"
  action?: SpellAction // the button at the end
  saving?: boolean
}>()
defineEmits<{ open: []; act: [SpellAction] }>()

const damage = computed(() => damageText(props.spell, props.caster))
const roll = computed(() => (props.spell.save_ability ? `${props.spell.save_ability.toUpperCase()} save` : props.spell.attack_type ? 'Spell attack' : ''))
const ready = computed(() => props.status === 'prepared' || props.status === 'always')
const removes = computed(() => props.action?.pick === null || props.action?.key === 'unprepare')
</script>

<template>
  <TomeRow :selected="selected" :ready="ready" :class="spellClass(spell)" @open="$emit('open')">
    <TomePicture :icon="SCHOOL_ICONS[spell.school]" class="size-12" />

    <!-- Phones: the numbers go below the name, so both have the whole width. -->
    <span class="flex min-w-0 flex-1 items-center gap-3.5 max-md:flex-col max-md:items-stretch max-md:gap-1">
    <span class="min-w-0 flex-1">
      <span class="block font-tavern text-lg leading-tight wrap-anywhere text-(--rarity-text)">{{ spell.name }}</span>
      <span class="block text-xs text-[#cdb994]">{{ [spell.school, castingTime(spell, true), spell.range].join(' · ') }}</span>
      <SpellTags :spell="spell" :status="status" class="mt-1" />
    </span>

    <span v-if="damage || roll || note" class="text-xs text-[#cdb994] max-md:flex max-md:flex-wrap max-md:gap-x-2.5 md:w-36 md:shrink-0 md:text-right">
      <span v-if="damage" class="block font-bold text-parchment">{{ damage }}</span>
      <span v-if="roll" class="block">{{ roll }}</span>
      <span v-if="note" class="block text-shine">{{ note }}</span>
    </span>
    </span>

    <template v-if="action" #end>
      <button
        type="button" class="tome-small" :class="{ 'is-danger': removes }" :disabled="saving" :aria-label="`${action.label}: ${spell.name}`" :title="action.label"
        @click="$emit('act', action)"
      ><FontAwesomeIcon :icon="removes ? faXmark : status === 'book' ? faCheck : faPlus" /></button>
    </template>
  </TomeRow>
</template>

<style scoped>
/* The x that takes a spell off the list. Any darker and it's hard to see on the leather. */
.tome-small.is-danger:not(:hover, :focus-visible) { border-color: #7a231d; color: #c22f26; }
</style>
