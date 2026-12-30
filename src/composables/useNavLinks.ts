import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useSessionDraftStore } from '@/stores/sessionDraft'

export type NavLink = {
  key: 'home' | 'campaign' | 'sessions' | 'characters' | 'inventory' | 'spells'
  label: string
  short: string // under the icon in the bottom nav
  to: string
  activeBase?: string // highlight the link anywhere under this path (defaults to `to`)
  icon: string // file name in assets/icons
  color: string
}

const icons = import.meta.glob<string>('/src/assets/icons/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
})
export const navIcon = (link: NavLink) => icons[`/src/assets/icons/${link.icon}.png`]

// The app's main pages, for the sidebar and for the bottom nav on phones.
export function useNavLinks() {
  const campaignStore = useCampaignStore()
  const sessionDraft = useSessionDraftStore()
  const router = useRouter()

  // While a session is being played (created from the New Session form and not finished yet),
  // "Game Sessions" jumps straight back into it instead of the list. Only for the campaign it
  // belongs to: after switching campaign, the link goes to that campaign's list again.
  // Finish Session clears the draft, which turns the link back into the list.
  const gameSessionsLink = computed(() => {
    const draft = sessionDraft.draft
    if (draft && draft.campaignId === campaignStore.current?.campaign_id) {
      return router.resolve({ name: 'game-session', params: { id: draft.sessionId } }).fullPath
    }
    return router.resolve({ name: 'game-sessions' }).fullPath
  })

  // computed() so the links re-evaluate when the campaign store changes.
  // With no campaign yet, "Campaign" goes straight to the create form.
  return computed<NavLink[]>(() => [
    { key: 'home', label: 'Adventurer\'s Hall', short: 'Hall', to: '/', icon: 'sign-gold', color: 'purple' },
    {
      key: 'campaign',
      label: 'Campaign',
      short: 'Campaign',
      to: campaignStore.hasCampaign ? '/campaign' : '/campaign/new',
      icon: 'lamp-gold',
      color: 'blue',
    },
    { key: 'sessions', label: 'Game Sessions', short: 'Sessions', to: gameSessionsLink.value, activeBase: '/game-sessions', icon: 'ink-gold', color: 'orange' },
    // The 'characters' route itself redirects to character creation when there's no character,
    // so the link can always point here. activeBase keeps it lit on /characters/new too.
    {
      key: 'characters',
      label: 'Characters',
      short: 'Character',
      to: router.resolve({ name: 'characters' }).fullPath,
      activeBase: '/characters',
      icon: 'd20-gold',
      color: 'green',
    },
    { key: 'inventory', label: 'Inventory', short: 'Inventory', to: router.resolve({ name: 'inventory' }).fullPath, icon: 'armor-gold', color: 'shine' },
    { key: 'spells', label: 'Spells', short: 'Spells', to: router.resolve({ name: 'spells' }).fullPath, icon: 'spellbook-gold', color: 'cyan' },
  ])
}
