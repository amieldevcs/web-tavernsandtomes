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
import LootsPanel from '@/components/session/LootsPanel.vue';
import SessionToolbar from '@/components/session/SessionToolbar.vue';

import { useSessionDraftStore } from '@/stores/sessionDraft';
import { useGameSessionStore } from '@/stores/gameSession';
import { useCampaignStore } from '@/stores/campaign';
import { useSessionAccess } from '@/composables/useSessionAccess';
import { useIsPhone } from '@/composables/useIsPhone'
import { useParty } from '@/composables/useParty';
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
// so the sidebar's Game Sessions link goes back to the list.
watch(
    () => store.session,
    (session) => {
        if (session?.status === 'done' && sessionDraft.draft?.sessionId === session.session_id) sessionDraft.clear()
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
    // Only while it's in progress: a done session is already finished.
    if (isWriter.value && !isDone.value) {
        buttons.push({
            label: finishing.value ? 'Finishing…' : 'Finish Session',
            variant: 'arcane',
            icon: 'castle-flag',
            intent: 'warning',
            onClick: finishSession,
            roles: ['admin', 'dm', 'story_writer'],
        })
    }
    return { buttons }
})

// Phones: the log and the loot are two tabs, each as long as it needs to be.
const isPhone = useIsPhone()
const TABS = [{ key: 'log', label: 'Session Logs' }, { key: 'loots', label: 'Loots' }] as const
const tab = ref<(typeof TABS)[number]['key']>('log')

const forgottenRealms = ref(draft?.forgottenRealms ?? '');
const realWorldLocation = ref(draft?.realWorldLocation ?? '');

// Opened by id (not from the draft): show that session's saved locations.
watch(() => store.session, (session) => {
    if (!session) return
    if (!realWorldLocation.value) realWorldLocation.value = session.real_world_location ?? ''
    if (!forgottenRealms.value) forgottenRealms.value = session.in_game_location?.[0]?.name ?? ''
})

// Characters Present: ids of the players marked present (see template).
// Shown as their characters (name + class) once they've made one, see lib/characters.ts.
const { party: players } = useParty()
const present = ref<number[]>([])
const presentCount = computed(() => present.value.length)

// The log line being edited in the quick-log window (Edit on a line).
const editing = ref<SessionEvent | null>(null)
watch(() => store.events, (events) => {
    // The edited line was deleted (or the log reloaded without it): stop editing.
    if (editing.value && !events.some((e) => e.id === editing.value?.id)) editing.value = null
})


</script>
<template>
    <!-- Who is at the table tonight. Green = present.
         The party comes from the members store; the DM runs the session, so only players are
         listed. Attendance is local for now: the API has no endpoint for session_participants
         yet (it's still a placeholder in GameSessionResource). -->
    <Panel class="mb-3">
        <!-- A disabled fieldset disables every input inside it at once: nothing can be changed
             once the session is done (admins excepted). -->
        <!-- min-w-0: a fieldset is otherwise as wide as the row of characters in it. -->
        <fieldset :disabled="isDone && !canWrite" class="min-w-0">
            <!-- The label on its own row, the party on the next. -->
            <legend class="mb-1.5 flex items-baseline gap-2 text-sm">
                <span class="font-tavern font-bold text-crimson">Characters Present</span>
                <span class="text-xs text-almond"><span class="font-bold text-ink">{{ presentCount }}</span>/{{ players.length }}</span>
            </legend>
            <div class="flex flex-wrap gap-2 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-1.5">
            <p v-if="players.length === 0" class="text-sm text-stone">No players in this party yet.</p>
            <label v-for="player in players" :key="player.userId" class="relative max-w-full cursor-pointer max-md:shrink-0">
                <input v-model="present" :value="player.userId" class="peer sr-only" type="checkbox" />
                <span class="flex min-h-8 items-center gap-1.5 rounded-lg text-sm border border-paper-edge bg-parchment/80 px-2.5 font-semibold wrap-anywhere transition-colors duration-200 peer-checked:border-green peer-checked:bg-green peer-checked:text-ink peer-checked:shadow-[0_0_10px_var(--color-green)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold">
                    <RpgIcon name="helmet" />
                    <!-- Character name on top, class underneath (smaller, lighter). -->
                    <span class="flex flex-col py-0.5 leading-tight">
                        <span>{{ player.name }}</span>
                        <span v-if="player.className" class="text-[11px] font-normal opacity-70">{{ player.className }}</span>
                    </span>
                </span>
            </label>
            </div>
        </fieldset>
    </Panel>

    <PanelTitle :img-src="sessionImage" :title="title" :subTitle="`session ${sessionNumber} · ${statusLabel}`" :settings="titleSettings" class="mb-3">
        <template #below-title>
            <fieldset :disabled="isDone && !canWrite" class="mt-1 mb-4 flex flex-wrap gap-x-6 gap-y-2">
                <legend class="sr-only">Locations</legend>
                <label class="location"><RpgIcon name="castle-flag" /><span class="sr-only">Forgotten Realms location</span>
                    <input id="in-game-location" v-model="forgottenRealms" type="text" placeholder="Forgotten Realms" title="Forgotten Realms" />
                </label>
                <label class="location"><FontAwesomeIcon :icon="faLocationDot" /><span class="sr-only">Real world location</span>
                    <input id="real-world-location" v-model="realWorldLocation" type="text" placeholder="Real world location" title="Real world location" />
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
            <LootsPanel :can-write="canWrite" />
        </Panel>
    </div>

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