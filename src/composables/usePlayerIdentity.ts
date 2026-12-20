import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'

// Who the logged-in user is AT THIS TABLE: once they've made a character in the current
// campaign, the sidebar and top bar show the character (name + profile picture) instead of
// the account. Comes from the campaign payload (my_character), so switching campaign switches
// the identity too. Falls back to the account name and initials.
export function usePlayerIdentity() {
  const auth = useAuthStore()
  const campaign = useCampaignStore()

  const character = computed(() => campaign.current?.my_character ?? null)
  const displayName = computed(() => character.value?.character_name || auth.user?.name || '')
  const accountName = computed(() => auth.user?.name ?? '')
  const avatarUrl = computed(() => character.value?.profile_picture_url ?? null)

  // "Gor'thar Ironfist" -> "GI": shown when there's no profile picture.
  const initials = computed(() =>
    displayName.value
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join(''),
  )

  // The table role for the sidebar card's second line.
  const roleLabel = computed(() => (campaign.current?.is_dm ? 'Dungeon Master' : 'Player'))

  return { character, displayName, accountName, avatarUrl, initials, roleLabel }
}
