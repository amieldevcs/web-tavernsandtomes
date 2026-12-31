<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import sessionImage from '@/assets/icons/ink-gold.png'
import PageActions from '@/components/common/PageActions.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import Panel from '@/components/elements/Panel.vue'
import SessionSummary from '@/components/session/SessionSummary.vue'
import NewSessionForm from '@/components/session/NewSessionForm.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import type { PageAction } from '@/types/pageAction'
import { useSessionDraftStore, type SessionDraft } from '@/stores/sessionDraft'
import { listSessions } from '@/api/sessions'
import { useCampaignRoles } from '@/composables/useCampaignRoles'
import { useCampaignStore } from '@/stores/campaign'
import type { GameSession } from '@/types/session'
import type { PanelTitleSettings } from '@/types/panelTitle'

// /game-sessions: every session of the CURRENT campaign, newest first.
const campaign = useCampaignStore()
const router = useRouter()
const route = useRoute()
const { canSee } = useCampaignRoles()
const sessionDraft = useSessionDraftStore()

// The New Session form opens below the banner when the banner button is clicked.
const showForm = ref(false)

// "+ New Session" lives in the banner. Same roles as the API's manageSessions policy:
// admins, the DM and story writers. Hidden when there is no campaign yet.
const titleSettings: PanelTitleSettings = {
  roles: ['admin', 'dm', 'story_writer'],
  buttons: [{ label: '+ New Session', onClick: () => (showForm.value = true), icon: 'quill-ink' }],
}

// The round button on phones. Not over the open form.
const isPhone = useIsPhone()
const actions = computed<PageAction[]>(() => (canSee(titleSettings.roles) && !showForm.value ? [{
  label: 'New Session', icon: 'quill-ink', intent: 'success',
  onClick: () => { showForm.value = true; window.scrollTo({ top: 0 }) },
}] : []))

const sessions = ref<GameSession[]>([])
const loading = ref(false)
const error = ref('')
let request = 0

async function load() {
  const id = campaign.current?.campaign_id
  sessions.value = []
  error.value = ''
  if (!id) return
  const requestId = ++request
  loading.value = true
  try {
    const list = await listSessions(id)
    if (requestId === request) sessions.value = list // API already sorts newest first
  } catch {
    if (requestId === request) error.value = 'Could not load the sessions.'
  } finally {
    if (requestId === request) loading.value = false
  }
}

// Load now, and again whenever the user switches campaign. loadMembers() feeds
// useSessionAccess (story-writer flag).
watch(
  () => campaign.current?.campaign_id,
  () => {
    showForm.value = false
    load()
    campaign.loadMembers()
  },
  { immediate: true },
)
// "Log a Session" on the campaign page links here with ?new=1: the form is open right away.
if (route.query.new) showForm.value = true

// Numbers already taken, so the form can suggest the next one and catch duplicates.
const usedNumbers = computed(() => sessions.value.map((s) => s.session_number))

// The form has saved the session; keep its details and continue on /game-sessions/new,
// where the session's log (game_session_events) is written.
function startSession(value: SessionDraft) {
  sessionDraft.save(value)
  router.push({ name: 'game-sessions-new' })
}

const campaignId = computed(() => campaign.current?.campaign_id ?? '')
</script>

<template>
  <PageActions v-if="isPhone" :actions="actions" />
  <div class="mb-5">
    <PanelTitle :img-src="sessionImage" title="The Chronicles" sub-title="session journal" :settings="titleSettings" />
  </div>

  <Panel v-if="!campaign.hasCampaign">
    <p class="text-leather">You are not in a campaign yet, so there are no sessions to show.</p>
  </Panel>

  <template v-else>
    <Panel v-if="showForm && canSee(titleSettings.roles)" class="mb-3">
      <h2 class="mb-3 font-tavern text-2xl font-bold text-crimson">New Session</h2>
      <!-- The next number comes from the sessions list, so wait until it's loaded. -->
      <p v-if="loading" class="text-leather">Checking the last session number…</p>
      <p v-else-if="error" class="text-red">Load the sessions first so the session number is right.</p>
      <NewSessionForm v-else :campaign-id="campaignId" :used-numbers="usedNumbers" @created="startSession" @cancel="showForm = false" />
    </Panel>

    <p v-if="loading" class="text-cream">Unrolling the scrolls…</p>

    <Panel v-else-if="error">
      <p class="text-red" role="alert">
        {{ error }} <button type="button" class="underline" @click="load">Try again</button>
      </p>
    </Panel>

    <Panel v-else-if="sessions.length === 0">
      <p class="text-leather">No sessions yet. Sessions appear here once the campaign has started.</p>
    </Panel>

    <div v-else id="all-sessions" class="all-sessions flex flex-col gap-3">
      <SessionSummary v-for="session in sessions" :key="session.session_id" :session="session" />
    </div>
  </template>
</template>
