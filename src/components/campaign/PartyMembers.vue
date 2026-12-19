<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useCampaignStore } from '@/stores/campaign'
import RpgIcon from '@/components/common/RpgIcon.vue'

// "chips" = compact, for the dashboard. "rows" = full list, for the campaign page.
const props = withDefaults(defineProps<{ variant?: 'chips' | 'rows' }>(), { variant: 'rows' })

const campaign = useCampaignStore()

// The store caches per campaign, so calling this from several places is cheap.
onMounted(() => campaign.loadMembers())
// When the current campaign changes, the store clears the list; load the new party.
watch(
  () => campaign.current?.campaign_id,
  () => campaign.loadMembers(),
)

function roleLabel(role: string): string {
  return role === 'dm' ? 'Dungeon Master' : role === 'co_dm' ? 'Co-DM' : 'Player'
}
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

    <!-- Compact chips -->
    <ul v-else-if="props.variant === 'chips'" class="flex flex-wrap gap-2">
      <li
        v-for="member in campaign.members"
        :key="member.id"
        class="flex items-center gap-1 rounded-full border border-gold bg-parchment/80 px-2.5 py-0.5 text-sm text-leather"
        :title="roleLabel(member.role)"
      >
        <RpgIcon :name="member.role === 'dm' ? 'crown' : 'helmet'" class="text-gold" />
        {{ member.name }}
      </li>
    </ul>

    <!-- Full rows -->
    <ul v-else class="flex flex-col divide-y divide-gold/40">
      <li v-for="member in campaign.members" :key="member.id" class="flex items-center gap-3 py-2">
        <span class="text-[22px] text-gold">
          <RpgIcon :name="member.role === 'dm' ? 'crown' : 'helmet'" />
        </span>
        <div class="min-w-0">
          <p class="truncate font-tavern font-bold text-leather">{{ member.name }}</p>
          <p class="text-xs text-almond">
            {{ roleLabel(member.role) }}
            <span v-if="member.is_admin"> · Admin</span>
            <span v-if="member.is_story_writer"> · Story writer</span>
          </p>
        </div>
      </li>
    </ul>
  </div>
</template>
