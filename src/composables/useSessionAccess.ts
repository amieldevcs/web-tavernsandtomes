import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'

// Mirrors CampaignPolicy on the API: who sees the WRITE controls.
// The API is the real gatekeeper (it answers 403); this only hides buttons that would fail.
//   write  = admin, story writer or DM
//   delete = admin or story writer
// is_story_writer isn't on the campaign, so we read it from the (cached) members list.
export function useSessionAccess() {
  const campaign = useCampaignStore()
  const auth = useAuthStore()

  const me = computed(() => campaign.members.find((m) => m.id === auth.user?.id))

  const canWrite = computed(
    () => !!campaign.current && (campaign.current.is_admin || campaign.current.is_dm || !!me.value?.is_story_writer),
  )
  const canDelete = computed(() => !!campaign.current && (campaign.current.is_admin || !!me.value?.is_story_writer))

  // Item information in the compendium: the same people. An admin can do everything a story writer can.
  const canEditItemInfo = canWrite

  // Adding items and homebrew by hand, and writing in the ledger. Not the DM, who hands out loot
  // and gold through the session log (CampaignPolicy::addItems and manageLedger).
  const canAddItems = computed(() => !!campaign.current && (campaign.current.is_admin || !!me.value?.is_story_writer))
  const canEditLedger = canAddItems

  return { canWrite, canDelete, canEditItemInfo, canAddItems, canEditLedger }
}
