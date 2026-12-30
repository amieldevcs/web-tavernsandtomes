import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import CampaignView from '@/views/CampaignView.vue'
import DashboardHome from '@/views/DashboardHome.vue'
import NewCampaign from '@/views/campaign/NewCampaignView.vue'
import GameSessionView from '@/views/session/GameSessionView.vue'
import NewSessionView from '@/views/session/NewSessionView.vue'

// Tell TypeScript which flags our routes may carry in `meta`.
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean // must be logged in
    requiresVerified?: boolean // must also have verified their email (UX only, see note below)
    guestOnly?: boolean // logged-in users are bounced away (login, register...)
    layout?: 'auth' // bare page without the sidebar/header
  }
}

// Every page of the app itself needs a logged-in, verified user. Adding the
// flags here once beats repeating them on each route.
const appRoutes: RouteRecordRaw[] = ([
  { path: '/', name: 'home', component: DashboardHome },
  { path: '/campaign', name: 'campaign', component: CampaignView },
  { path: '/game-sessions', name: 'game-sessions', component: GameSessionView },
  // Listed before /game-sessions/:id so "new" is never read as a session id.
  { path: '/game-sessions/new', name: 'game-sessions-new', component: NewSessionView },
  // The same session page, for any session by id. props: true passes :id to the page as a
  // prop instead of it reading route.params itself.
  { path: '/game-sessions/:id', name: 'game-session', component: NewSessionView, props: true },
  // "Characters" in the sidebar. With no character in the current campaign yet, go to
  // character creation instead; with no campaign at all, make a campaign first (a character
  // always belongs to one). beforeEnter runs after the global guard below, which has already
  // loaded the current campaign, so hasCharacter is reliable here. Doing it in the route
  // (not the sidebar) means typed URLs and bookmarks get the same redirect.
  {
    path: '/characters',
    component: () => import('@/views/character/CharacterView.vue'),
    // The sheet's sections are child routes: CharacterView draws the frame and the section
    // buttons and loads the character once, the child fills the page. The first child has an
    // empty path, so /characters (route name 'characters') opens the Character section.
    children: [
      { path: '', name: 'characters', component: () => import('@/views/character/sheet/SheetInformation.vue') },
      { path: 'abilities', name: 'character-abilities', component: () => import('@/views/character/sheet/SheetAbilities.vue') },
      { path: 'equipment', name: 'character-equipment', component: () => import('@/views/character/sheet/SheetEquipment.vue') },
      { path: 'features', name: 'character-features', component: () => import('@/views/character/sheet/SheetFeatures.vue') },
      { path: 'tools', name: 'character-tools', component: () => import('@/views/character/sheet/SheetTools.vue') },
      { path: 'diary', name: 'character-diary', component: () => import('@/views/character/sheet/SheetDiary.vue') },
    ],
    beforeEnter: () => {
      const campaign = useCampaignStore()
      if (!campaign.hasCampaign) return { name: 'campaign-new' }
      if (!campaign.hasCharacter) return { name: 'character-new' }
    },
  },
  // A party member's sheet, opened from the campaign page. The same page and sections as above,
  // except the Diary, which has no route here at all. Section names are the ones above with
  // "party-" in front (PARTY_SHEET_SECTIONS in lib/characterSheet.ts).
  {
    path: '/party/:characterId(\\d+)',
    component: () => import('@/views/character/CharacterView.vue'),
    props: (route) => ({ characterId: Number(route.params.characterId) }),
    children: [
      { path: '', name: 'party-characters', component: () => import('@/views/character/sheet/SheetInformation.vue') },
      { path: 'abilities', name: 'party-character-abilities', component: () => import('@/views/character/sheet/SheetAbilities.vue') },
      { path: 'equipment', name: 'party-character-equipment', component: () => import('@/views/character/sheet/SheetEquipment.vue') },
      { path: 'features', name: 'party-character-features', component: () => import('@/views/character/sheet/SheetFeatures.vue') },
      { path: 'tools', name: 'party-character-tools', component: () => import('@/views/character/sheet/SheetTools.vue') },
    ],
    // Your own character opens as your own sheet, Diary included.
    beforeEnter: (to) => {
      if (Number(to.params.characterId) === useCampaignStore().current?.my_character_id) return { name: 'characters' }
    },
  },
  {
    path: '/characters/new',
    name: 'character-new',
    component: () => import('@/views/character/NewCharacterView.vue'),
    // The mirror of the guard above: one character per campaign, so someone who already
    // has one goes to it instead of creating a second (the API would refuse it anyway).
    beforeEnter: () => {
      const campaign = useCampaignStore()
      if (!campaign.hasCampaign) return { name: 'campaign-new' }
      if (campaign.hasCharacter) return { name: 'characters' }
    },
  },
  // One page with three sections; without one it opens the party's items.
  {
    path: '/inventory/:tab(characters|ledger)?',
    name: 'inventory',
    component: () => import('@/views/inventory/InventoryView.vue'),
    props: (route) => ({ tab: route.params.tab || 'party' }),
  },
  { path: '/character-sheets', name: 'character-sheets', component: DashboardHome },
  // Which tabs there are depends on the class, see spellTabs() in lib/spells.ts.
  {
    path: '/spells/:tab(prepared|gained|learn)?',
    name: 'spells',
    component: () => import('@/views/spells/SpellsView.vue'),
    props: (route) => ({ tab: route.params.tab || 'known' }),
  },
  { path: '/campaign/new', name: 'campaign-new', component: NewCampaign },
  // Both act on the CURRENT campaign (like /campaign), so they need no :id.
  { path: '/campaign/edit', name: 'campaign-edit', component: () => import('@/views/campaign/EditCampaignView.vue') },
  { path: '/campaign/invite', name: 'campaign-invite', component: () => import('@/views/campaign/InvitePlayersView.vue') },

  // Was `component: () => {}`, which renders nothing. Lazy-loads the real page.
  { path: '/about', name: 'about', component: () => import('../views/About.vue') },
] as RouteRecordRaw[]).map((route) => ({ ...route, meta: { requiresAuth: true, requiresVerified: true } }))

const authRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { guestOnly: true, layout: 'auth' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { guestOnly: true, layout: 'auth' },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/auth/ForgotPasswordView.vue'),
    meta: { guestOnly: true, layout: 'auth' },  
  },
  {
    // Not guestOnly: someone already logged in can still follow a reset email.
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
    meta: { layout: 'auth' },
  },
  {
    // Logged in but not yet verified.
    path: '/verify-email',
    name: 'verify-email',
    component: () => import('@/views/auth/VerifyEmailView.vue'),
    meta: { requiresAuth: true, layout: 'auth' },
  },
  {
    // The link in the invitation email. Open to everyone: the page itself offers sign in,
    // sign up or accept, depending on who is looking.
    path: '/invitations/:token',
    name: 'invitation',
    component: () => import('@/views/InvitationView.vue'),
    props: true,
    meta: { layout: 'auth' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...appRoutes, ...authRoutes],
})

// Runs before every navigation.
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init() // first time: asks the API who we are; afterwards: instant

  // Once we know who they are, also learn their current campaign (one small request, instant
  // afterwards). The sidebar needs it to point its link, and awaiting it here means the link
  // is right on first paint.
  if (auth.isAuthenticated) await useCampaignStore().init()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'home' }
  }
  if (to.meta.requiresVerified && auth.isAuthenticated && !auth.isVerified) {
    return { name: 'verify-email' }
  }
})

export default router