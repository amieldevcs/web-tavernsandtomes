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
const draft = sessionDraft.draft;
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

// Quick logs only for writers (admin, DM, story writer) of the campaign this session is in.
const canWrite = computed(
    () => access.canWrite.value && !!store.session && store.session.campaign_id === campaign.current?.campaign_id,
)

const title = computed(() => store.session?.title || draft?.title || 'Session Name')
const sessionNumber = computed(() => store.session?.session_number ?? draft?.sessionNumber ?? '')

// "Finish Session" in the banner. game_sessions has no "finished" column, so finishing
// stores nothing new: it closes an open combat (so the log doesn't end mid-fight), forgets
// the draft, and goes back to the sessions list. The log itself is already saved line by line.
const finishing = ref(false)
async function finishSession() {
    if (finishing.value) return
    if (!window.confirm('Finish this session and go back to Game Sessions?')) return
    finishing.value = true
    try {
        const combat = deriveCombat(store.events)
        if (combat.active) {
            await store.addEvent({ log_type: 'combat', log_action: COMBAT_END, round: combat.round || null })
        }
        sessionDraft.clear()
        await router.push({ name: 'game-sessions' })
    } catch (err) {
        window.alert(parseApiError(err).message)
    } finally {
        finishing.value = false
    }
}

// Same roles as the API's manageSessions policy (admins, the DM, story writers).
const titleSettings = computed<PanelTitleSettings | undefined>(() =>
    canWrite.value
        ? {
              roles: ['admin', 'dm', 'story_writer'],
              buttons: [
                  {
                      label: finishing.value ? 'Finishing…' : 'Finish Session',
                      variant: 'arcane',
                      icon: 'castle-flag',
                      color: 'orange',
                      onClick: finishSession,
                  },
              ],
          }
        : undefined,
)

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
            
            <PanelTitle :img-src="sessionImage" :title="title" :subTitle="`session ${sessionNumber}`" :settings="titleSettings" class="mb-3"/>

            <Panel class="min-h-[28rem] flex-1 overflow-y-auto">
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
            </Panel>

            <Panel class="min-h-[28rem] flex-1">
                <LootsPanel />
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