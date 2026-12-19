<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import RpgIcon from '@/components/common/RpgIcon.vue';
import sessionImage from "@/assets/icons/ink-gold.png";
import PanelTitle from "@/components/elements/PanelTitle.vue";
import Panel from '@/components/elements/Panel.vue';
import SessionLogWindow from '@/components/session/SessionLogWindow.vue';
import TextField from '@/components/auth/TextField.vue';
import LootsPanel from '@/components/session/LootsPanel.vue';
import SessionToolbar from '@/components/session/SessionToolbar.vue';

import { useSessionDraftStore } from '@/stores/sessionDraft';
import { useGameSessionStore } from '@/stores/gameSession';
import { useCampaignStore } from '@/stores/campaign';
import { useSessionAccess } from '@/composables/useSessionAccess';
import { COMBAT_END, deriveCombat } from '@/lib/combat';
import { parseApiError } from '@/lib/error';
import type { SessionEvent } from '@/types/session';
import type { PanelTitleSettings } from '@/types/panelTitle';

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
watch(() => campaign.current?.campaign_id, () => campaign.loadMembers(), { immediate: true })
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
async function finishSession() {
    if (finishing.value) return
    if (!window.confirm('Finish this session? It will be marked Done and locked; only an admin can change it afterwards.')) return
    finishing.value = true
    try {
        const combat = deriveCombat(store.events)
        if (combat.active) {
            await store.addEvent({ log_type: 'combat', log_action: COMBAT_END, round: combat.round || null })
        }
        await store.finish()
        sessionDraft.clear()
        await router.push({ name: 'game-sessions' })
    } catch (err) {
        window.alert(parseApiError(err).message)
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
            color: 'blue',
        },
    ]
    // Only while it's in progress: a done session is already finished.
    if (isWriter.value && !isDone.value) {
        buttons.push({
            label: finishing.value ? 'Finishing…' : 'Finish Session',
            variant: 'arcane',
            icon: 'castle-flag',
            color: 'orange',
            onClick: finishSession,
            roles: ['admin', 'dm', 'story_writer'],
        })
    }
    return { buttons }
})

const forgottenRealms = ref(draft?.forgottenRealms ?? '');
const realWorldLocation = ref(draft?.realWorldLocation ?? '');

// Opened by id (not from the draft): show that session's saved locations.
watch(() => store.session, (session) => {
    if (!session) return
    if (!realWorldLocation.value) realWorldLocation.value = session.real_world_location ?? ''
    if (!forgottenRealms.value) forgottenRealms.value = session.in_game_location?.[0]?.name ?? ''
})

// The log line being edited in the quick-log window (Edit on a line).
const editing = ref<SessionEvent | null>(null)
watch(() => store.events, (events) => {
    // The edited line was deleted (or the log reloaded without it): stop editing.
    if (editing.value && !events.some((e) => e.id === editing.value?.id)) editing.value = null
})


</script>
<template>
    <div class="flex gap-3 items-stretch">
        <div class="basis-3/4 flex flex-col">
            
            <PanelTitle :img-src="sessionImage" :title="title" :subTitle="`session ${sessionNumber} · ${statusLabel}`" :settings="titleSettings" class="mb-3"/>

            <!-- Grows with its entries up to 600px, then scrolls inside instead of stretching the page. -->
            <Panel class="min-h-[28rem] max-h-[600px] flex-1 !overflow-y-auto">
                <div class="panel-title border-b-1 border-gold pb-5 mb-5 flex justify-between items-center">
                    <h2 class="text-[45px] font-quarrel leading-0 flex items-center">
                        <RpgIcon name="scroll-unfurled" class="text-light me-2"/>
                        Session Logs
                    </h2>

                    <div class="log-counter text-sm font-medium px-2 py-1 rounded bg-gold border border-yellow">
                        <span class="log-counter-count">{{ store.events.length }}</span> <span>{{ store.events.length === 1 ? 'Entry' : 'Entries' }}</span>
                    </div>
                </div>

                <!-- Session Body -->
                <div class="session-body flex flex-col gap-2 items-center justify-center relative">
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
                        v-else-if="store.session"
                        :can-write="canWrite"
                        :editing-id="editing?.id ?? null"
                        @edit="editing = $event"
                    />
                </div>

            </Panel>
        </div>
        
        <div class="basis-1/4 flex flex-col">
            <Panel class="mb-3">
                <!-- A disabled fieldset disables every input inside it at once: the details
                     can't be changed once the session is done (admins excepted). -->
                <fieldset :disabled="isDone && !canWrite" class="contents">
                <div>
                    <h3 class="font-tavern text-xl font-bold text-crimson">Session Details</h3>
                </div>

                <div class="mb-2">
                    <span>Characters Present</span> <span>4</span>/<span>5</span>
                </div>
                <div class="flex flex-row flex-wrap gap-2 mb-3">
                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>
                </div>  

                <div>
                    <TextField id="in-game-location" label="Forgotten Realms" type="text" v-model="forgottenRealms"/>
                </div>
                <div>
                    <TextField id="real-world-location" label="Real World Location" type="text" v-model="realWorldLocation"/>
                </div>
                </fieldset>
            </Panel>

            <Panel class="min-h-[28rem] flex-1">
                <fieldset :disabled="isDone && !canWrite" class="contents">
                    <LootsPanel />
                </fieldset>
            </Panel>
        </div>
    </div>

    <!-- session logger toolbar (quick logs), for writers only.
         Sticky, not fixed: it sits 30px under the panels and only pins itself to the bottom
         of the screen once the page is taller than the screen. It must be a direct child of
         <main> (no wrapper div) or sticky has no room to move. The negative margins cancel
         main's padding so it reaches from the sidebar to the right edge and the bottom. -->
    <SessionToolbar
        v-if="canWrite"
        :editing="editing"
        class="mt-[30px] -mx-4 -mb-8 md:-mx-8"
        @done-editing="editing = null"
    />

</template>
<style>

</style>