<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import RpgIcon from '@/components/common/RpgIcon.vue'
import Panel from '@/components/elements/Panel.vue'
import { heroesFirst, needsCharacter, roleLabel } from '@/lib/characters'
import { useCampaignStore } from '@/stores/campaign'

// The party on the dashboard: a picture and a name each, four next to each other. The campaign
// page has the big cards (PartyPanel.vue).
const campaign = useCampaignStore()

// The store caches per campaign, so calling this from several places is cheap.
onMounted(() => campaign.loadMembers())
// When the current campaign changes, the store clears the list; load the new party.
watch(() => campaign.current?.campaign_id, () => campaign.loadMembers())

// Pictures that failed to load (file deleted) show the icon instead.
const broken = ref(new Set<string>())

const members = computed(() => heroesFirst(campaign.members).map((m) => {
  const url = m.character?.profile_picture_url
  return {
    id: m.id,
    name: m.character?.character_name ?? m.name,
    picture: url && !broken.value.has(url) ? url : null,
    icon: m.role === 'dm' ? 'crown' : 'helmet',
    // Only what the name doesn't say already.
    note: m.role !== 'player' ? roleLabel(m.role) : needsCharacter(m) ? 'No character yet' : '',
    to: m.character ? { name: 'party-characters', params: { characterId: m.character.id } } : null,
  }
}))
</script>

<template>
  <Panel>
    <section aria-labelledby="dashboard-party">
      <h2 id="dashboard-party" class="mb-4 flex items-center gap-2 font-tavern text-[24px] text-almond"><RpgIcon name="double-team" /> Party Members<template v-if="members.length"> ({{ members.length }})</template></h2>

      <p v-if="campaign.loadingMembers && !members.length" class="text-sm text-almond" role="status">Gathering the party…</p>
      <p v-else-if="campaign.membersError && !members.length" class="text-sm text-maroon" role="alert">
        Could not load the party.
        <button type="button" class="underline" @click="campaign.loadMembers(true)">Try again</button>
      </p>
      <p v-else-if="!members.length" class="text-sm text-almond">No adventurers yet.</p>

      <ul v-else class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <li v-for="m in members" :key="m.id" class="min-w-0">
          <component :is="m.to ? RouterLink : 'div'" v-bind="m.to ? { to: m.to } : {}" class="member" :class="{ 'is-link': m.to }">
            <span class="picture">
              <img v-if="m.picture" :src="m.picture" alt="" class="size-full object-cover" @error="broken.add(m.picture)" />
              <RpgIcon v-else :name="m.icon" class="text-4xl leading-none" />
            </span>
            <span class="line-clamp-2 font-tavern text-lg leading-tight break-words text-ink">{{ m.name }}</span>
            <span v-if="m.note" class="text-xs text-almond">{{ m.note }}</span>
          </component>
        </li>
      </ul>
    </section>
  </Panel>
</template>

<style scoped>
.member {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid var(--color-paper-edge);
  border-radius: 6px;
  background: color-mix(in srgb, var(--color-cream) 60%, transparent);
  padding: 1rem 0.5rem;
  text-align: center;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.member.is-link:hover, .member.is-link:focus-visible { border-color: var(--color-gold); box-shadow: 0 0 12px #ca901166; }
.member.is-link:focus-visible { outline: 2px solid var(--color-gold); outline-offset: 2px; }
.picture {
  display: grid;
  width: 6rem;
  height: 6rem;
  place-items: center;
  overflow: hidden;
  border: 2px solid var(--color-gold);
  border-radius: 50%;
  background: radial-gradient(circle at 30% 20%, #805235, #352119);
  color: #ffe0ab;
}
</style>
