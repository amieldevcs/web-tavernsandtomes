<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'

import IconExpandMore from '~icons/material-symbols/ExpandMore'
import IconCheck from '~icons/material-symbols/Check'
import IconAdd from '~icons/material-symbols/Add'

import { faDungeon } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const store = useCampaignStore();

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const errorMessage = ref('')

// The list is only downloaded the first time the dropdown is opened.
async function toggle() {
  open.value = !open.value
  if (open.value) await store.loadCampaigns()
}

async function choose(campaignId: string) {
  errorMessage.value = ''
  try {
    await store.setCurrent(campaignId)
    open.value = false
  } catch {
    errorMessage.value = 'Could not switch campaign. Please try again.'
  }
}

// Close when clicking anywhere outside the dropdown, or pressing Escape.
function onDocumentClick(event: MouseEvent) {
  if (root.value && (root.value === null) ) open.value = false

  console.log('----')
  console.log(root.value)
  console.log(event.target as Node);
  console.log(Node)
  console.log('----')
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})
// Always remove listeners we added, or they pile up every time this component is re-created.
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})


</script>

<template>
    <div class="relative">
      <button
          v-if="store.hasCampaign"
          class="button border border-timber px-2 py-1" 
          id="campaign-switcher"
          @click="toggle"
          aria-haspopup="listbox"
          :aria-expanded="open"
          >
          
          
          <div class="flex flex-wrap flex-row items-center" id="current-campaign-button">
              <div class="me-3">
                  <FontAwesomeIcon :icon="faDungeon" class="text-shine arcane-shine arcane-text text-[20px]"/>
              </div>
              <div class="flex flex-col items-start">
                <div class="text-stone text-xs">
                    Current Campaign:
                </div>
                <div class="flex flex-row items-center">
                    <span class="text-gold font-tavern">{{ store.current?.campaign_name }}</span>
                    <IconExpandMore aria-hidden="true" class="text-gold"/>
                </div>
              </div>
            </div>
            <!-- end current-campaign-button -->
      </button>
      <!-- End Campaign toggler -->

      <RouterLink v-else to="/campaign/new" class="text-cream underline">
          Create a Campaign
      </RouterLink>

      <!-- Popup Switcher -->
      <div
        v-if="open"
        class="absolute left-0 z- mt-3 w-64 rounded-lg border border-timber bg-cream text-leather shadow-lg"
      >
        <p v-if="store.loadingList" class="px-4 py-3 text-sm">Loading campaigns…</p>

        <div v-else-if="store.listError" class="px-4 py-3 text-sm">
          Could not load your campaigns.
          <button type="button" class="underline" @click="store.loadCampaigns(true)">Retry</button>
        </div>

        <ul v-else role="listbox" aria-label="Switch campaign" class="max-h-72 overflow-y-auto py-1">
          <li v-for="campaign in store.campaigns" :key="campaign.campaign_id" role="presentation">
            <button
              type="button"
              role="option"
              :aria-selected="campaign.is_current"
              :disabled="store.switching"
              class="flex w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-parchment disabled:opacity-60"
              @click="choose(campaign.campaign_id)"
            >
              <span class="truncate" :class="{ 'font-bold': campaign.is_current }">
                {{ campaign.campaign_name }}
              </span>
              <IconCheck v-if="campaign.is_current" class="shrink-0 text-blue" aria-hidden="true" />
            </button>
          </li>
        </ul>

        <p v-if="errorMessage" class="px-4 pb-2 text-sm text-red">{{ errorMessage }}</p>

        <div class="flex flex-col border-t border-timber/40 py-1 text-sm">
          <RouterLink to="/campaign" class="px-4 py-2 hover:bg-parchment" @click="open = false">
            Manage campaigns
          </RouterLink>
          <RouterLink
            to="/campaign/new"
            class="flex items-center gap-1 px-4 py-2 hover:bg-parchment"
            @click="open = false"
          >
            <IconAdd aria-hidden="true" /> New campaign
          </RouterLink>
        </div>
      </div>
    </div>
    <!-- end relative -->

</template>