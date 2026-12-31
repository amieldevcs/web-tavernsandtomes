<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDragon, faFeather } from '@fortawesome/free-solid-svg-icons'
import IconSportsBar from '~icons/material-symbols/SportsBar'
import dashboardImage from '@/assets/icons/sign-gold.png'
import { listSessions } from '@/api/sessions'
import PartyMembers from '@/components/campaign/PartyMembers.vue'
import CreateCharacterPanel from '@/components/characters/CreateCharacterPanel.vue'
import RpgIcon from '@/components/common/RpgIcon.vue'
import Panel from '@/components/elements/Panel.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import Separator from '@/components/elements/Separator.vue'
import { usePlayerIdentity } from '@/composables/usePlayerIdentity'
import { useRuleset } from '@/composables/useRuleset'
import { formatDate } from '@/lib/format'
import { useCampaignStore } from '@/stores/campaign'
import type { GameSession } from '@/types/session'

const campaignStore = useCampaignStore()
const campaign = computed(() => campaignStore.current)
// The character's name once there is one in this campaign, the account's until then.
const { displayName } = usePlayerIdentity()
const { ruleset } = useRuleset()

const lastSession = ref<GameSession | null>(null)
const sessionState = ref<'loading' | 'ready' | 'failed'>('loading')
let request = 0

async function loadLastSession() {
  // Ignores the answer for a campaign the user already switched away from.
  const id = campaign.value?.campaign_id
  const requestId = ++request
  lastSession.value = null
  if (!id) return
  sessionState.value = 'loading'
  try {
    const [newest] = await listSessions(id) // the API sorts newest first
    if (requestId !== request) return
    lastSession.value = newest ?? null
    sessionState.value = 'ready'
  } catch {
    if (requestId === request) sessionState.value = 'failed'
  }
}
watch(() => campaign.value?.campaign_id, loadLastSession, { immediate: true })

const lastSessionLabel = computed(() => {
  const s = lastSession.value
  return s ? `Last: ${formatDate(s.session_date) || `Session ${s.session_number}`}` : ''
})
</script>

<template>
  <div class="mb-5">
    <PanelTitle :img-src="dashboardImage" :title="`Welcome Back, ${displayName || 'Adventurer'}`" sub-title="Tavern Hearth" />
  </div>

  <Panel v-if="!campaign" class="text-center">
    <p class="py-8">You are not in a campaign yet. <RouterLink :to="{ name: 'campaign-new' }" class="font-bold underline">Start one.</RouterLink></p>
  </Panel>

  <div v-else class="grid gap-5">
    <!-- Only renders when the user has no character in the current campaign. -->
    <CreateCharacterPanel />

    <Panel>
      <h2 class="flex items-center gap-2 font-tavern text-[28px] font-bold text-almond"><IconSportsBar aria-hidden="true" /> Your Current Campaign</h2>
      <Separator padding="px-2 py-1" />

      <div class="mt-3 grid gap-5 text-leather lg:grid-cols-[3fr_2fr]">
        <div class="min-w-0">
          <h3 class="font-tavern text-[28px] break-words">{{ campaign.campaign_name }}</h3>
          <p class="max-w-[600px] font-island text-[30px] leading-8 break-words">{{ campaign.description }}</p>
        </div>

        <ul class="flex flex-wrap items-start justify-around gap-4 text-center">
          <li>
            <RouterLink :to="{ name: 'campaign' }" class="fact is-link">
              <RpgIcon name="helmet" class="icon" />
              {{ campaignStore.memberCount }} {{ campaignStore.memberCount === 1 ? 'Member' : 'Members' }}
            </RouterLink>
          </li>
          <li class="fact"><FontAwesomeIcon :icon="faDragon" class="icon" /> D&D 5e {{ ruleset }}</li>
          <li>
            <RouterLink v-if="lastSession" :to="{ name: 'game-session', params: { id: lastSession.session_id } }" class="fact is-link">
              <FontAwesomeIcon :icon="faFeather" class="icon" /> {{ lastSessionLabel }}
            </RouterLink>
            <span v-else class="fact" role="status">
              <FontAwesomeIcon :icon="faFeather" class="icon" />
              <template v-if="sessionState === 'loading'">Looking up…</template>
              <button v-else-if="sessionState === 'failed'" type="button" class="underline" @click="loadLastSession">Could not load. Try again</button>
              <template v-else>No sessions yet</template>
            </span>
          </li>
        </ul>
      </div>
    </Panel>

    <PartyMembers />
  </div>
</template>

<style scoped>
.fact { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
.fact .icon { height: 25px; font-size: 25px; line-height: 1; color: var(--color-gold); }
.is-link:hover, .is-link:focus-visible { color: var(--color-maroon); text-decoration: underline; }
</style>
