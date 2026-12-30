<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { faFlagCheckered, faHourglassEnd, faListOl } from '@fortawesome/free-solid-svg-icons'

import GlyphButton from '../common/GlyphButton.vue';
import ArcaneButton from '../common/ArcaneButton.vue';
import QuickLogPanel from './QuickLogPanel.vue';
import InitiativeDialog from './InitiativeDialog.vue';
import ActiveEffects from './ActiveEffects.vue';

import { useGameSessionStore } from '@/stores/gameSession'
import { COMBAT_END, NEXT_ROUND, activeEffects, deriveCombat } from '@/lib/combat'
import { parseApiError } from '@/lib/error'
import {
  COMBAT_KINDS,
  NORMAL_KINDS,
  QUICK_LOG_KINDS,
  kindOfEvent,
  restPayload,
  type QuickLogKind,
  type RestAction,
} from '@/lib/quickLog'
import type { SessionEvent } from '@/types/session'
import { useToastStore } from '@/stores/toast'
import { useUiStore } from '@/stores/ui'

// The quick-log window at the bottom of the session page.
//   - top row: one ArcaneButton per quick log (the open one is "active"), the rests, and
//     Roll Initiative / Finish Combat
//   - below: the fields of the open quick log + Current Entry preview + "+ Add Entry"
// Combat is read from the log (combat_start ... combat_end), so a reload keeps the mode.
// The window has a fixed 420px height so switching log type never makes it jump; a form
// taller than that (e.g. many item rows) scrolls inside the window.
const props = defineProps<{ editing: SessionEvent | null }>()
const emit = defineEmits<{ doneEditing: [] }>()

const store = useGameSessionStore()

const combat = computed(() => deriveCombat(store.events))
const kinds = computed(() => (combat.value.active ? COMBAT_KINDS : NORMAL_KINDS))
const kind = ref<QuickLogKind>(NORMAL_KINDS[0]!)
const panel = ref<InstanceType<typeof QuickLogPanel> | null>(null)

// Who the logs are about. Kept here, so it survives switching between the quick logs.
const character = ref('')

const initiativeOpen = ref(false)
const finishing = ref(false)
const message = ref('')

// Entering / leaving combat swaps the button set; keep the open kind if it exists in both
// (Skill Check, Notes), otherwise open the first one.
watch(kinds, (list) => {
  if (!list.includes(kind.value)) kind.value = list[0]!
})

let before: QuickLogKind | null = null
// "Edit" on a log line opens that line's quick log.
watch(
  () => props.editing,
  (event) => {
    const editKind = event && kindOfEvent(event)
    if (editKind) {
      before ??= kind.value
      kind.value = editKind
    } else if (before) {
      // Done: back to the quick log that was open.
      if (kinds.value.includes(before)) kind.value = before
      before = null
    }
  },
)

function choose(next: QuickLogKind) {
  if (props.editing) emit('doneEditing') // switching kind abandons the edit
  before = null
  kind.value = next
  nextTick(() => panel.value?.focus())
}

const toast = useToastStore()
const ui = useUiStore()

async function finishCombat() {
  if (finishing.value) return
  finishing.value = true
  message.value = ''
  try {
    await store.addEvent({ log_type: 'combat', log_action: COMBAT_END, round: combat.value.round || null })
    toast.success('Combat finished')
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error('Could not finish combat', message.value)
  } finally {
    finishing.value = false
  }
}
// Everybody had a turn: the next round, as a line in the log. Everything logged from now on belongs
// to it, and the spells that last count down.
const advancing = ref(false)
async function endRound() {
  if (advancing.value || !combat.value.active) return
  advancing.value = true
  message.value = ''
  const before = activeEffects(store.events)
  try {
    const round = combat.value.round + 1
    await store.addEvent({ log_type: 'combat', log_action: NEXT_ROUND, round })
    const left = new Set(activeEffects(store.events).map((e) => e.key))
    const over = before.filter((e) => !left.has(e.key)).map((e) => e.name)
    toast.success(`Round ${round}`, over.length ? `No longer active: ${over.join(', ')}.` : undefined)
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error('Could not end the round', message.value)
  } finally {
    advancing.value = false
  }
}

// Short / Long Rest: one click = one "Party — Short Rest" line, no form. Not during combat
// (you can't rest mid-fight), and one at a time so a double-click doesn't log two rests.
const resting = ref<RestAction | null>(null)
async function rest(action: RestAction) {
  if (resting.value || combat.value.active) return
  resting.value = action
  message.value = ''
  try {
    await store.addEvent(restPayload(action))
    toast.success(action === 'short_rest' ? 'Short rest logged' : 'Long rest logged')
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error('Could not log the rest', message.value)
  } finally {
    resting.value = null
  }
}
</script>
<template>
    <!-- The bar is fixed to the bottom of the screen, so it takes no room in the page. This
         wrapper reserves the same height, so the end of the page can scroll clear of the bar.
         The height is set once, here; the bar inherits it. Short screens: at most 55%. -->
    <div class="h-[420px] max-h-[55vh]">
    <!-- headerOffsetClass: starts where the sidebar ends, collapsed or not (like the header). -->
    <nav
        class="fixed start-0 end-0 bottom-0 z-20 h-[inherit] max-h-[inherit] overflow-y-auto border-t pt-2 pb-5 backdrop-blur-sm transition-[inset,background-color,border-color] duration-300"
        :class="[ui.headerOffsetClass, combat.active ? 'bg-[#5b1a17]/90 border-red' : 'bg-leather/80 border-gold']"
        aria-label="Quick logs"
    >
        <!-- Quick-log types + rests + combat. The divider below separates them from the form. -->
        <div
            class="mx-auto flex max-w-screen flex-wrap items-center justify-between gap-3 py-2 px-5 mb-3 border-b"
            :class="combat.active ? 'border-cream/40' : 'border-gold/60'"
        >

            <div class="flex flex-wrap gap-2" role="group" aria-label="Quick log type">
                <GlyphButton
                    v-for="key in kinds"
                    :key="key"
                    size="sm"
                    :label="QUICK_LOG_KINDS[key].label"
                    :arcaneColor="QUICK_LOG_KINDS[key].color"
                    :icon="QUICK_LOG_KINDS[key].icon"
                    iconType="fontawesome"
                    :active="kind === key"
                    :aria-pressed="kind === key"
                    @click="choose(key)"
                />
            </div>

            <div class="flex flex-wrap items-center gap-2">
                <span v-if="combat.active" class="font-tavern text-lg text-cream">Round {{ combat.round }}</span>
                <!-- You can't rest in a fight, so these two make room for the rounds. -->
                <template v-if="combat.active">
                    <GlyphButton
                        size="sm" label="Initiative" iconType="fontawesome" :icon="faListOl" intent="warning" aria-haspopup="dialog"
                        @click="initiativeOpen = true"
                    />
                    <GlyphButton
                        size="sm" :loading="advancing" :label="advancing ? 'Ending…' : 'End Round'" iconType="fontawesome" :icon="faHourglassEnd"
                        intent="success" :disabled="advancing" @click="endRound"
                    />
                </template>
                <template v-else>
                <GlyphButton
                    size="sm"
                    :loading="resting === 'short_rest'" :label="resting === 'short_rest' ? 'Resting…' : 'Short Rest'"
                    iconType="rpg"
                    icon="vial"
                    intent="success"
                    :disabled="!!resting"
                    class="disabled:cursor-not-allowed disabled:opacity-50"
                    @click="rest('short_rest')"
                />
                <GlyphButton
                    size="sm"
                    :loading="resting === 'long_rest'" :label="resting === 'long_rest' ? 'Resting…' : 'Long Rest'"
                    iconType="rpg"
                    icon="campfire"
                    intent="success"
                    tone="blue"
                    :disabled="!!resting"
                    class="disabled:cursor-not-allowed disabled:opacity-50"
                    @click="rest('long_rest')"
                />
                </template>
                <ArcaneButton
                    v-if="!combat.active"
                    type="button"
                    size="sm"
                    label="Roll Initiative"
                    iconType="rpg"
                    icon="crossed-swords"
                    intent="danger"
                    @click="initiativeOpen = true"
                />
                <ArcaneButton
                    v-else
                    type="button"
                    size="sm"
                    :loading="finishing" :label="finishing ? 'Finishing…' : 'Finish Combat'"
                    iconType="fontawesome"
                    :icon="faFlagCheckered"
                    intent="danger"
                    tone="lime"
                    :disabled="finishing"
                    @click="finishCombat"
                />
            </div>

        </div>

        <p v-if="message" class="mx-5 mb-3 rounded border border-red bg-red/10 p-2 text-sm text-cream" role="alert">{{ message }}</p>

        <div class="px-5 pb-2">
            <ActiveEffects v-if="combat.active" :round="combat.round" class="mb-3" />
            <QuickLogPanel
                ref="panel"
                v-model:character="character"
                :kind="kind"
                :combat="combat.active"
                :round="combat.active ? combat.round : null"
                :editing="editing"
                @saved="editing && emit('doneEditing')"
                @cancel-edit="emit('doneEditing')"
            />
        </div>

        <InitiativeDialog v-model:open="initiativeOpen" />
    </nav>
    </div>
</template>

<style>

</style>
