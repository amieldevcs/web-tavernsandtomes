<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { faFlagCheckered } from '@fortawesome/free-solid-svg-icons'

import GlyphButton from '../common/GlyphButton.vue';
import PageActions from '../common/PageActions.vue';
import TavernDialog from '../common/TavernDialog.vue';
import ArcaneButton from '../common/ArcaneButton.vue';
import QuickLogPanel from './QuickLogPanel.vue';
import InitiativeDialog from './InitiativeDialog.vue';

import { useIsCompact } from '@/composables/useIsCompact'
import { useIsPhone } from '@/composables/useIsPhone'
import type { PageAction } from '@/types/pageAction'
import { useGameSessionStore } from '@/stores/gameSession'
import { COMBAT_END, deriveCombat } from '@/lib/combat'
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
// On phones and tablets there is no window: the round button lists the same things, and a quick log
// opens in a dialog, on phones over the full screen.
// Combat is read from the log (combat_start ... combat_end), so a reload keeps the mode.
// The window has a fixed 340px height so switching log type never makes it jump; a form
// taller than that (e.g. many item rows) scrolls inside the window.
const props = defineProps<{ editing: SessionEvent | null }>()
const emit = defineEmits<{ doneEditing: [] }>()

const store = useGameSessionStore()

const combat = computed(() => deriveCombat(store.events))
const kinds = computed(() => (combat.value.active ? COMBAT_KINDS : NORMAL_KINDS))
const kind = ref<QuickLogKind>(NORMAL_KINDS[0]!)
const panel = ref<InstanceType<typeof QuickLogPanel> | null>(null)

const initiativeOpen = ref(false)
const finishing = ref(false)
const message = ref('')

// Entering / leaving combat swaps the button set; keep the open kind if it exists in both
// (Skill Check, Notes), otherwise open the first one.
watch(kinds, (list) => {
  if (!list.includes(kind.value)) kind.value = list[0]!
}, { immediate: true }) // the page can also open during a fight

// "Edit" on a log line opens that line's quick log.
watch(
  () => props.editing,
  (event) => {
    const editKind = event && kindOfEvent(event)
    if (editKind) kind.value = editKind
  },
)

function choose(next: QuickLogKind) {
  if (props.editing) emit('doneEditing') // switching kind abandons the edit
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
    ? [{ label: 'Finish Combat', icon: faFlagCheckered, iconType: 'fontawesome' as const, intent: 'danger' as const, tone: 'lime', onClick: finishCombat }]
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
                    :icon="QUICK_LOG_KINDS[key].icon" iconType="fontawesome" :active="kind === key" :aria-pressed="kind === key" @click="kind = key"
                />
            </div>
            <h3 class="mb-3 text-center font-tavern text-xl text-cream">{{ QUICK_LOG_KINDS[kind].label }}</h3>
            <QuickLogPanel
                :kind="kind" :combat="combat.active" :round="combat.active ? combat.round : null" :editing="editing"
                @saved="logDialog = false" @cancel-edit="logDialog = false"
            />
        </TavernDialog>
        <InitiativeDialog v-model:open="initiativeOpen" />
    </div>
    <!-- The bar is fixed to the bottom of the screen, so it takes no room in the page. This
         wrapper reserves the same height, so the end of the page can scroll clear of the bar.
         The height is set once, here; the bar inherits it. Short screens: at most half. -->
    <div v-else class="h-[340px] max-h-[50vh]">
    <!-- headerOffsetClass: starts where the sidebar ends, collapsed or not (like the header). -->
    <nav
        class="fixed start-0 end-0 bottom-0 z-20 h-[inherit] max-h-[inherit] overflow-y-auto border-t pt-2 pb-5 transition-[inset,background-color,border-color] duration-300"
        :class="[ui.headerOffsetClass, combat.active ? 'bg-red/60 border-red' : 'bg-leather/80 border-gold']"
        aria-label="Quick logs"
    >
        <!-- Quick-log types + rests + combat. The divider below separates them from the form. -->
        <div
            class="mx-auto flex max-w-screen flex-wrap items-center justify-between gap-3 py-3 px-5 mb-5 border-b"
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
                <GlyphButton
                    size="sm"
                    :label="resting === 'short_rest' ? 'Resting…' : 'Short Rest'"
                    iconType="rpg"
                    icon="vial"
                    intent="success"
                    :disabled="!!resting || combat.active"
                    :title="combat.active ? 'Finish combat before resting' : 'Log a short rest for the party'"
                    class="disabled:cursor-not-allowed disabled:opacity-50"
                    @click="rest('short_rest')"
                />
                <GlyphButton
                    size="sm"
                    :label="resting === 'long_rest' ? 'Resting…' : 'Long Rest'"
                    iconType="rpg"
                    icon="campfire"
                    intent="success"
                    tone="blue"
                    :disabled="!!resting || combat.active"
                    :title="combat.active ? 'Finish combat before resting' : 'Log a long rest for the party'"
                    class="disabled:cursor-not-allowed disabled:opacity-50"
                    @click="rest('long_rest')"
                />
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
                    :label="finishing ? 'Finishing…' : 'Finish Combat'"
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
            <QuickLogPanel
                ref="panel"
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
