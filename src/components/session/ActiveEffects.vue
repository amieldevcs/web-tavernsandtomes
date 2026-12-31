<script setup lang="ts">
import { computed, ref } from 'vue'
import { faHourglassHalf, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { EFFECT_END, activeEffects, type ActiveEffect } from '@/lib/combat'
import { roundsText } from '@/lib/sessionLog'
import { useGameSessionStore } from '@/stores/gameSession'
import { useToastStore } from '@/stores/toast'

// Buffs and other spells that still work in this fight, with the rounds they have left. Counted
// from the log. × when one stops early: concentration broken, dispelled.
const props = defineProps<{ round: number }>()
const store = useGameSessionStore()
const toast = useToastStore()

const effects = computed(() => activeEffects(store.events))
const ending = ref(false)

async function end(effect: ActiveEffect) {
  if (ending.value) return
  ending.value = true
  try {
    await store.addEvent({
      log_type: 'combat', log_action: EFFECT_END, log_characters: effect.caster, round: props.round,
      details: { spell: { name: effect.name }, ...(effect.targets && { target: effect.targets }) },
    })
  } catch (e) {
    toast.apiError(`Could not end ${effect.name}`, e)
  } finally {
    ending.value = false
  }
}
</script>

<template>
  <ul v-if="effects.length" class="flex flex-wrap items-center gap-1.5" aria-label="Active spells">
    <li v-for="e in effects" :key="e.key" class="flex items-center gap-1.5 rounded border border-shine/60 bg-leather/80 px-2 py-0.5 text-xs text-cream">
      <FontAwesomeIcon :icon="faHourglassHalf" class="text-shine" />
      <span><b>{{ e.name }}</b><template v-if="e.targets"> on {{ e.targets }}</template> <span class="opacity-75">({{ [e.caster, e.concentration && 'concentration'].filter(Boolean).join(', ') }})</span></span>
      <b v-if="e.roundsLeft !== null" :class="e.roundsLeft === 1 ? 'text-[#ff9d92]' : 'text-shine'">{{ e.roundsLeft === 1 ? 'last round' : `${e.roundsLeft > 100 ? roundsText(e.roundsLeft) : `${e.roundsLeft} rounds`} left` }}</b>
      <button type="button" class="cursor-pointer px-0.5 hover:text-[#ff9d92]" :aria-label="`${e.name} of ${e.caster ?? 'nobody'} ends`" :disabled="ending" @click="end(e)"><FontAwesomeIcon :icon="faXmark" /></button>
    </li>
  </ul>
</template>
