<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useCampaignStore } from '@/stores/campaign'
import RpgIcon from '@/components/common/RpgIcon.vue'
import { needsCharacter, roleLabel } from '@/lib/characters'

// The party as compact chips, for the dashboard. The campaign page shows cards (PartyPanel.vue).

const campaign = useCampaignStore()

// The store caches per campaign, so calling this from several places is cheap.
onMounted(() => campaign.loadMembers())
// When the current campaign changes, the store clears the list; load the new party.
watch(
  () => campaign.current?.campaign_id,
  () => campaign.loadMembers(),
)
</script>

<template>
  <div>
    <p v-if="campaign.loadingMembers && campaign.members.length === 0" class="text-sm text-stone">
      Gathering the party…
    </p>

    <p v-else-if="campaign.membersError" class="text-sm text-red" role="alert">
      Could not load the party.
      <button type="button" class="underline" @click="campaign.loadMembers(true)">Try again</button>
    </p>

    <p v-else-if="campaign.members.length === 0" class="text-sm text-stone">No adventurers yet.</p>

    <ul v-else class="flex flex-wrap gap-2">
      <li
        v-for="member in campaign.members"
        :key="member.id"
        class="flex items-center gap-1 rounded-full border border-gold bg-parchment/80 px-2.5 py-0.5 text-sm text-leather"
        :title="roleLabel(member.role)"
      >
        <RpgIcon :name="member.role === 'dm' ? 'crown' : 'helmet'" class="text-gold" />
        {{ member.name }}
        <!-- Flowbite badge, warning colours: this player still has to make their character. -->
        <span
          v-if="needsCharacter(member)"
          class="ms-0.5 inline-flex items-center gap-1 rounded-sm bg-warning-soft px-1.5 py-0.5 text-[11px] font-semibold text-fg-warning"
          title="Hasn't created a character yet"
        >
          <RpgIcon name="quill-ink" /> No character
        </span>
      </li>
    </ul>
  </div>
</template>
