import { computed } from 'vue'
import { useCampaignStore } from '@/stores/campaign'
import { findPartyMember, partyFrom } from '@/lib/characters'

// The current campaign's party (from the cached members list), shown as characters.
// The session page loads the members; every component that needs the party reads it here.
export function useParty() {
  const campaign = useCampaignStore()

  const party = computed(() => partyFrom(campaign.members))
  const names = computed(() => party.value.map((p) => p.name))

  const memberFor = (name: string | null | undefined) => findPartyMember(party.value, name)

  return { party, names, memberFor }
}
