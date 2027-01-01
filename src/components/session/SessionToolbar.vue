<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { faChevronDown, faChevronUp, faFlagCheckered, faHourglassEnd, faListOl } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { useWindowSize } from '@vueuse/core'

import GlyphButton from '../common/GlyphButton.vue';
import PageActions from '../common/PageActions.vue';
import TavernDialog from '../common/TavernDialog.vue';
import ArcaneButton from '../common/ArcaneButton.vue';
import QuickLogPanel from './QuickLogPanel.vue';
import InitiativeDialog from './InitiativeDialog.vue';
import ActiveEffects from './ActiveEffects.vue';

import { useIsCompact } from '@/composables/useIsCompact'
import { useIsPhone } from '@/composables/useIsPhone'
import type { PageAction } from '@/types/pageAction'
import { useGameSessionStore } from '@/stores/gameSession'
import { COMBAT_END, NEXT_ROUND, activeEffects, deriveCombat } from '@/lib/combat'
import { parseApiError } from '@/lib/error'
import {
  COMBAT_KINDS,
  NORMAL_KINDS,
  QUICK_LOG_KINDS,
  kindOfEvent,
  restPayload,
  tabOf,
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
// On phones and tablets there is no window: the round button lists the same things, and a quick log
// opens in a dialog, on phones over the full screen.
// Combat is read from the log (combat_start ... combat_end), so a reload keeps the mode.
// The window keeps its height so switching log type never makes it jump; a taller form (e.g. many
// item rows) scrolls inside. Drag the top edge for another height; the ribbon above it hides it all.
const props = defineProps<{ editing: SessionEvent | null }>()
const emit = defineEmits<{ doneEditing: [] }>()

const store = useGameSessionStore()
const ui = useUiStore()

const combat = computed(() => deriveCombat(store.events))
const kinds = computed(() => (combat.value.active ? COMBAT_KINDS : NORMAL_KINDS))
const kind = ref<QuickLogKind>(NORMAL_KINDS[0]!)
const panel = ref<InstanceType<typeof QuickLogPanel> | null>(null)

// Who the logs are about. Kept here, so it survives switching between the quick logs.
const character = ref('')

const initiativeOpen = ref(false)
const finishing = ref(false)
const message = ref('')

// Entering / leaving combat swaps the button set. A fight opens on Attack; after it the open kind
// stays if it exists in both (Skill Check, Notes), otherwise the first one opens.
watch(kinds, (list) => {
  if (!list.includes(tabOf(kind.value)) || (combat.value.active && !props.editing)) kind.value = list[0]!
}, { immediate: true }) // the page can also open during a fight

let before: QuickLogKind | null = null
// "Edit" on a log line opens that line's quick log.
watch(
  () => props.editing,
  (event) => {
    const editKind = event && kindOfEvent(event)
    if (editKind) {
      before ??= kind.value
      kind.value = editKind
      ui.quickLogsHidden = false // the form has to be in sight
    } else if (before) {
      // Done: back to the quick log that was open.
      if (kinds.value.includes(tabOf(before))) kind.value = before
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

// ---- Height ---------------------------------------------------------------------------------
const RIBBON = 28 // sticks out above the bar, and is all that's left when it's hidden
const MIN = 160 // the buttons and a bit of the form
const { height: screen } = useWindowSize()
const highest = computed(() => Math.max(MIN, Math.round(screen.value * 0.85)))
const height = computed(() => {
  if (ui.quickLogsHidden) return 0
  // Not resized: 420px, but at most 55% of a short screen.
  return ui.quickLogsHeight ? Math.min(ui.quickLogsHeight, highest.value) : Math.round(Math.min(420, screen.value * 0.55))
})
const resize = (to: number) => (ui.quickLogsHeight = Math.round(Math.min(Math.max(to, MIN), highest.value)))
const dragging = ref(false)
function startDrag(e: PointerEvent) {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) // keep following outside the edge
  dragging.value = true
}
const drag = (e: PointerEvent) => dragging.value && resize(screen.value - e.clientY)

const toast = useToastStore()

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

// ---- Phones and tablets -----------------------------------------------------------------------
const isPhone = useIsPhone()
const isCompact = useIsCompact()
const logOpen = ref(false)
// Closing the screen also gives up the edit it was opened for.
const logDialog = computed({
  get: () => isCompact.value && logOpen.value,
  set: (open) => {
    logOpen.value = open
    if (!open && props.editing) emit('doneEditing')
  },
})
watch(() => props.editing, (event) => { if (event) logOpen.value = true })
const logTitle = computed(() => (props.editing ? 'Edit entry' : combat.value.active ? `Round ${combat.value.round}` : 'Quick log'))

const actions = computed<PageAction[]>(() => [
  ...kinds.value.map((key): PageAction => ({
    label: QUICK_LOG_KINDS[key].label, icon: QUICK_LOG_KINDS[key].icon, iconType: 'fontawesome', color: QUICK_LOG_KINDS[key].color,
    onClick: () => { kind.value = key; logOpen.value = true },
  })),
  ...(combat.value.active
    ? [
        { label: 'End Round', icon: faHourglassEnd, iconType: 'fontawesome' as const, intent: 'success' as const, onClick: endRound },
        { label: 'Initiative', icon: faListOl, iconType: 'fontawesome' as const, intent: 'warning' as const, onClick: () => { initiativeOpen.value = true } },
        { label: 'Finish Combat', icon: faFlagCheckered, iconType: 'fontawesome' as const, intent: 'danger' as const, tone: 'lime', onClick: finishCombat },
      ]
    : [
        { label: 'Short Rest', icon: 'vial', intent: 'success' as const, onClick: () => { rest('short_rest') } },
        { label: 'Long Rest', icon: 'campfire', intent: 'success' as const, tone: 'blue', onClick: () => { rest('long_rest') } },
        { label: 'Roll Initiative', icon: 'crossed-swords', intent: 'danger' as const, onClick: () => { initiativeOpen.value = true } },
      ]),
])
</script>
<template>
    <div v-if="isCompact" data-still>
        <PageActions :actions="actions" />
        <!-- Which round it is, always in view during a fight. -->
        <p v-if="combat.active" class="fixed start-4 md:start-28 bottom-[calc(var(--bottom-now)+1.25rem)] z-20 rounded-full border border-red bg-[#5b1a17] px-4 py-1.5 font-tavern text-cream shadow-lg transition-[bottom] duration-300">
            Round {{ combat.round }}
        </p>
        <TavernDialog v-model:open="logDialog" :title="logTitle" :size="isPhone ? 'full' : 'lg'">
            <div v-if="!editing" class="mb-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Quick log type">
                <GlyphButton
                    v-for="key in kinds" :key="key" size="sm" phoneIcon :label="QUICK_LOG_KINDS[key].label" :arcaneColor="QUICK_LOG_KINDS[key].color"
                    :icon="QUICK_LOG_KINDS[key].icon" iconType="fontawesome" :active="tabOf(kind) === key" :aria-pressed="tabOf(kind) === key" @click="kind = key"
                />
            </div>
            <ActiveEffects v-if="combat.active && !editing" :round="combat.round" class="mb-3" />
            <h3 class="mb-3 text-center font-tavern text-xl text-cream">{{ QUICK_LOG_KINDS[kind].label }}</h3>
            <QuickLogPanel
                v-model:character="character" :kind="kind" :combat="combat.active" :round="combat.active ? combat.round : null" :editing="editing"
                @saved="logDialog = false" @cancel-edit="logDialog = false" @switch="kind = $event"
            />
        </TavernDialog>
        <InitiativeDialog v-model:open="initiativeOpen" />
    </div>
    <!-- The bar is fixed to the bottom of the screen, so it takes no room in the page. This
         wrapper reserves the same height, so the end of the page can scroll clear of the bar.
         With the ribbon on top. -->
    <div v-else :style="{ height: `${height + RIBBON}px` }">
    <!-- headerOffsetClass: starts where the sidebar ends, collapsed or not (like the header). -->
    <nav
        class="fixed start-0 end-0 bottom-0 z-20 flex flex-col border-t backdrop-blur-sm transition-[inset,background-color,border-color] duration-300"
        :class="[ui.headerOffsetClass, combat.active ? 'bg-[#5b1a17]/90 border-red' : 'bg-leather/80 border-gold']"
        :style="{ height: `${height}px` }"
        aria-label="Quick logs"
    >
        <!-- The ribbon: outside the bar, so it takes no room from it. -->
        <button
            type="button" class="absolute end-8 bottom-full grid h-6 w-14 cursor-pointer place-items-center rounded-t-lg border border-b-0 text-sm text-shine transition-colors hover:text-cream focus-visible:outline-2 focus-visible:outline-gold"
            :class="combat.active ? 'border-red bg-[#5b1a17]' : 'border-gold bg-leather'"
            :aria-label="ui.quickLogsHidden ? 'Show the quick logs' : 'Hide the quick logs'" :aria-expanded="!ui.quickLogsHidden" aria-controls="quick-logs"
            @click="ui.quickLogsHidden = !ui.quickLogsHidden"
        >
            <FontAwesomeIcon :icon="ui.quickLogsHidden ? faChevronUp : faChevronDown" />
        </button>

        <div
            v-if="!ui.quickLogsHidden"
            class="group grid h-4 shrink-0 cursor-ns-resize touch-none place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
            role="separator" tabindex="0" aria-orientation="horizontal" aria-label="Height of the quick logs"
            :aria-valuenow="height" :aria-valuemin="MIN" :aria-valuemax="highest"
            @pointerdown.prevent="startDrag" @pointermove="drag" @pointerup="dragging = false" @pointercancel="dragging = false"
            @dblclick="ui.quickLogsHeight = 0"
            @keydown.up.prevent="resize(height + 24)" @keydown.down.prevent="resize(height - 24)"
        >
            <span class="h-1 w-14 rounded-full transition-colors group-hover:bg-shine" :class="dragging ? 'bg-shine' : 'bg-gold/70'"></span>
        </div>

        <!-- v-show: what was typed is still there when it comes back. -->
        <div v-show="!ui.quickLogsHidden" id="quick-logs" class="min-h-0 flex-1 overflow-y-auto pb-5">
        <!-- Quick-log types + rests + combat. The divider below separates them from the form. -->
        <div
            class="mx-auto flex max-w-screen flex-wrap items-center justify-between gap-3 pb-2 px-5 mb-3 border-b"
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
                    :active="tabOf(kind) === key"
                    :aria-pressed="tabOf(kind) === key"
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
                @switch="kind = $event"
            />
        </div>
        </div>

        <InitiativeDialog v-model:open="initiativeOpen" />
    </nav>
    </div>
</template>

<style>

</style>
