<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faLocationDot } from '@fortawesome/free-solid-svg-icons'
import RpgIcon from '@/components/common/RpgIcon.vue';
import sessionImage from "@/assets/icons/ink-gold.png";
import GlyphButton from '@/components/common/GlyphButton.vue'
import PanelTitle from "@/components/elements/PanelTitle.vue";
import Panel from '@/components/elements/Panel.vue';
import SessionLogWindow from '@/components/session/SessionLogWindow.vue';
import PresenceDialog from '@/components/session/PresenceDialog.vue';
import LootsPanel from '@/components/session/LootsPanel.vue';
import SessionToolbar from '@/components/session/SessionToolbar.vue';

import { useSessionDraftStore } from '@/stores/sessionDraft';
import { useGameSessionStore } from '@/stores/gameSession';
import { useCampaignStore } from '@/stores/campaign';
import { useCustomTargetsStore } from '@/stores/customTargets';
import { useSessionAccess } from '@/composables/useSessionAccess';
import { useIsPhone } from '@/composables/useIsPhone'
import { COMBAT_END, deriveCombat } from '@/lib/combat';
import type { SessionEvent } from '@/types/session';
import type { PanelTitleSettings } from '@/types/panelTitle';
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'

// The session page. Two ways in:
//   /game-sessions/new  -> the session just created by the New Session form (the draft)
//   /game-sessions/:id  -> any session, by id
const props = defineProps<{ id?: string }>()

// Filled from the New Session form on /game-sessions (kept in sessionStorage as a draft).
const sessionDraft = useSessionDraftStore();
// The stored running session, but only when it IS the session on this page: opening another
// session by id must not show the running one's title or locations.
const draft = sessionDraft.draft && (!props.id || sessionDraft.draft.sessionId === props.id) ? sessionDraft.draft : null;
const router = useRouter();
const store = useGameSessionStore();
const campaign = useCampaignStore();
const access = useSessionAccess();

const sessionId = computed(() => props.id ?? draft?.sessionId ?? null)

watch(sessionId, (id) => (id ? store.load(id) : store.reset()), { immediate: true })
// Members tell us whether the user is a story writer (one of the roles that can write).
// force: a player may have made their character since the list was cached, and the session
// page shows characters (names, classes, pictures) everywhere.
watch(() => campaign.current?.campaign_id, () => campaign.loadMembers(true), { immediate: true })
// Don't flash this session's log when the next one opens.
onBeforeUnmount(() => store.reset())

// A finished session is locked: no quick logs, no edits, no detail changes. Campaign admins
// are the exception (same rule as CampaignPolicy::editSession on the API).
const isDone = computed(() => store.session?.status === 'done')
const isAdmin = computed(() => !!campaign.current?.is_admin)

// Writers (admin, DM, story writer) of the campaign this session is in, and not locked.
const isWriter = computed(
    () => access.canWrite.value && !!store.session && store.session.campaign_id === campaign.current?.campaign_id,
)
const canWrite = computed(() => isWriter.value && (!isDone.value || isAdmin.value))

// A writer opening a session makes it the running one, so the sidebar's "Game Sessions"
// link brings them back here. Players only read, so their sidebar keeps the list.
watch(
    () => (canWrite.value && !isDone.value ? store.session : null),
    (session) => { if (session) sessionDraft.track(session) },
    { immediate: true },
)

// The running session was finished (here or by someone else): stop treating it as running,
// so the sidebar's Game Sessions link goes back to the list. The names somebody typed as a target
// were only for this evening.
const customTargets = useCustomTargetsStore()
watch(
    () => store.session,
    (session) => {
        if (session?.status !== 'done') return
        if (sessionDraft.draft?.sessionId === session.session_id) sessionDraft.clear()
        customTargets.clear(session.session_id)
    },
)

const title = computed(() => store.session?.title || draft?.title || 'Session Name')
const sessionNumber = computed(() => store.session?.session_number ?? draft?.sessionNumber ?? '')
const statusLabel = computed(() => (isDone.value ? 'Done' : 'In Progress'))

// "Finish Session" in the banner: closes an open combat (so the log doesn't end mid-fight),
// marks the session done on the API (which locks it), forgets it as the running session,
// and goes back to the sessions list.
const finishing = ref(false)
const toast = useToastStore()
const confirm = useConfirmStore()
async function finishSession() {
    if (finishing.value) return
    if (!(await confirm.ask({
        title: 'Finish session', confirmLabel: 'Finish',
        message: 'Finish this session? It will be marked Done and locked; only an admin can change it afterwards.',
    }))) return
    finishing.value = true
    try {
        // First: once it's done, only an admin could still save them.
        if (!(await saveLocations())) return
        const combat = deriveCombat(store.events)
        if (combat.active) {
            await store.addEvent({ log_type: 'combat', log_action: COMBAT_END, round: combat.round || null })
        }
        await store.finish()
        toast.success('Session finished', `${title.value} is done and locked.`)
        sessionDraft.clear()
        await router.push({ name: 'game-sessions' })
    } catch (err) {
        toast.apiError('Could not finish the session', err)
    } finally {
        finishing.value = false
    }
}

// Banner buttons. "All Sessions" (app navigation, so a GlyphButton) is for everyone, because
// the sidebar's Game Sessions link now opens the running session instead of the list.
// "Finish Session" only for writers: same roles as the API's manageSessions policy.
const titleSettings = computed<PanelTitleSettings | undefined>(() => {
    if (!store.session) return undefined
    const buttons: NonNullable<PanelTitleSettings['buttons']> = [
        {
            label: 'All Sessions',
            to: { name: 'game-sessions' },
            icon: 'scroll-unfurled',
            intent: 'secondary',
        },
    ]
    if (canWrite.value) {
        buttons.push({
            label: 'Players',
            variant: 'arcane',
            icon: 'helmet',
            intent: 'secondary',
            onClick: () => { presenceOpen.value = true },
        })
    }
    // Only while it's in progress: a done session is already finished.
    if (isWriter.value && !isDone.value) {
        buttons.push({
            label: finishing.value ? 'Finishing…' : 'Finish Session',
            loading: finishing.value,
            variant: 'arcane',
            icon: 'castle-flag',
            intent: 'warning',
            onClick: finishSession,
            roles: ['admin', 'dm', 'story_writer'],
        })
    }
    return { buttons }
})

const presenceOpen = ref(false)

// Phones: the log and the loot are two tabs, each as long as it needs to be.
const isPhone = useIsPhone()
const TABS = [{ key: 'log', label: 'Session Logs' }, { key: 'loots', label: 'Loots' }] as const
const tab = ref<(typeof TABS)[number]['key']>('log')

const forgottenRealms = ref(draft?.forgottenRealms ?? '');
const realWorldLocation = ref(draft?.realWorldLocation ?? '');

// What is saved wins from the draft, which only fills the boxes until the session is loaded. By id:
// saving something else gives a new copy of the same session, and must not undo what is being typed.
watch(() => store.session?.session_id, () => {
    if (!store.session) return
    realWorldLocation.value = store.session.real_world_location ?? ''
    forgottenRealms.value = store.session.in_game_location?.[0]?.name ?? ''
})

// Saved when you leave a box, and once more by Finish Session. One after the other: two at the same
// time could both link a place. Returns false when it failed.
let savingLocations = Promise.resolve(true)
function saveLocations(): Promise<boolean> {
    savingLocations = savingLocations.then(async () => {
        if (!canWrite.value) return true
        try {
            if (await store.saveLocations(realWorldLocation.value, forgottenRealms.value)) toast.success('Location saved')
            return true
        } catch (err) {
            toast.apiError('Could not save the location', err)
            return false
        }
    })
    return savingLocations
}

// The log line being edited in the quick-log window (Edit on a line).
const editing = ref<SessionEvent | null>(null)
watch(() => store.events, (events) => {
    // The edited line was deleted (or the log reloaded without it): stop editing.
    if (editing.value && !events.some((e) => e.id === editing.value?.id)) editing.value = null
})


</script>
<template>
    <PanelTitle :img-src="sessionImage" :title="title" :subTitle="`session ${sessionNumber} · ${statusLabel}`" :settings="titleSettings" class="mb-3">
        <template #below-title>
            <fieldset :disabled="!canWrite" class="mt-1 mb-4 flex flex-wrap gap-x-6 gap-y-2">
                <legend class="sr-only">Locations</legend>
                <label class="location"><RpgIcon name="castle-flag" /><span class="sr-only">Forgotten Realms location</span>
                    <input id="in-game-location" v-model="forgottenRealms" type="text" maxlength="150" placeholder="Forgotten Realms" @change="saveLocations" />
                </label>
                <label class="location"><FontAwesomeIcon :icon="faLocationDot" /><span class="sr-only">Real world location</span>
                    <input id="real-world-location" v-model="realWorldLocation" type="text" maxlength="150" placeholder="Real world location" @change="saveLocations" />
                </label>
            </fieldset>
        </template>
    </PanelTitle>

    <nav v-if="isPhone" class="mb-3 grid grid-cols-2 gap-1.5" aria-label="Session sections">
        <GlyphButton
            v-for="t in TABS" :key="t.key" size="sm" class="min-h-10" :label="t.label"
            :active="tab === t.key" :aria-pressed="tab === t.key" @click="tab = t.key"
        />
    </nav>

    <!-- 65 to 45. Both panels are equally high on wide screens and scroll inside, so they always
         end on the same line. -->
    <div class="grid gap-3 lg:h-[650px] lg:grid-cols-[minmax(0,65fr)_minmax(0,45fr)]">
        <!-- v-show: what was typed in the other tab is still there. -->
        <Panel v-show="!isPhone || tab === 'log'" class="full-panel md:max-h-[650px] md:min-h-[28rem] lg:min-h-0">
            <div class="flex h-full min-h-0 flex-col">
                <div class="panel-title mb-4 flex items-center justify-between border-b-1 border-gold pb-5 max-md:hidden">
                    <h2 class="flex items-center font-quarrel text-[45px] leading-0">
                        <RpgIcon name="scroll-unfurled" class="text-light me-2"/>
                        Session Logs
                    </h2>
                    <div class="log-counter rounded border border-yellow bg-gold px-2 py-1 text-sm font-medium">
                        <span class="log-counter-count">{{ store.events.length }}</span> <span>{{ store.events.length === 1 ? 'Entry' : 'Entries' }}</span>
                    </div>
                </div>

                <!-- Session Body: scrolls, the title above stays. ps-4: room for the round icons,
                     which stick out to the left of the timeline. -->
                <div class="session-body relative flex min-h-0 flex-1 flex-col items-center gap-2 overflow-x-hidden overflow-y-auto ps-4 max-md:ps-3">
                    <p v-if="!sessionId" class="text-stone">
                        No session open.
                        <RouterLink :to="{ name: 'game-sessions' }" class="underline">Start one from Game Sessions.</RouterLink>
                    </p>
                    <p v-else-if="store.loading" class="text-stone">Unrolling the scrolls…</p>
                    <p v-else-if="store.error" class="text-red" role="alert">{{ store.error }}</p>
                    <p v-if="isDone && store.session" class="w-full rounded border border-gold bg-gold/15 p-2 text-sm text-cedar" role="status">
                        🔒 This session is finished and locked.
                        <template v-if="canWrite">As an admin you can still edit it.</template>
                    </p>
                    <SessionLogWindow
                        v-if="store.session"
                        :can-write="canWrite"
                        :editing-id="editing?.id ?? null"
                        @edit="editing = $event"
                    />
                </div>
            </div>
        </Panel>

        <Panel v-show="!isPhone || tab === 'loots'" class="full-panel md:max-h-[650px] md:min-h-[28rem] lg:min-h-0">
            <LootsPanel :can-write="canWrite" @edit="editing = $event" />
        </Panel>
    </div>

    <PresenceDialog v-if="canWrite" v-model:open="presenceOpen" />

    <!-- session logger toolbar (quick logs), for writers only.
         Always fixed to the bottom of the screen; the component reserves its own space here,
         30px under the panels. -mb-8 cancels main's bottom padding, which the bar would hide. -->
    <SessionToolbar
        v-if="canWrite"
        :editing="editing"
        class="mt-[30px] -mb-8"
        @done-editing="editing = null"
    />

</template>
<style scoped>
/* Panel wraps its content in a div of its own; let that fill the panel too. */
.full-panel :deep(> div) { height: 100%; }

.location {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    border-bottom: 1px solid var(--color-timber);
    color: var(--color-gold);
}
.location:focus-within { border-color: var(--color-shine); }
.location input {
    width: 13rem;
    border: 0;
    background: transparent;
    padding: 0.25rem 0;
    color: var(--color-parchment);
    box-shadow: none;
}
.location input::placeholder { color: var(--color-stone); }
.location input:focus { outline: none; }
</style>