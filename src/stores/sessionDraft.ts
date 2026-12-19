import { defineStore } from 'pinia'
import { useSessionStorage } from '@vueuse/core'
import type { GameSession } from '@/types/session'

// The RUNNING session: the one being played and logged right now. Set when the New Session
// form creates a session, and when a writer opens a session page. Cleared by Finish Session.
// The sidebar's "Game Sessions" link jumps back into it while it is set.
//
// Kept in sessionStorage (per browser tab) so a page refresh on /new doesn't lose it.
export interface SessionDraft {
  sessionId: string // game_sessions.session_id of the saved session
  campaignId: string
  sessionNumber: number
  title: string
  realWorldLocation: string
  forgottenRealms: string
  notes: string
}

export const useSessionDraftStore = defineStore('sessionDraft', () => {
  const draft = useSessionStorage<SessionDraft | null>('tnt:new-session-draft', null, {
    // Needed because the default value is null: tells VueUse to store it as JSON.
    serializer: { read: (v) => (v ? JSON.parse(v) : null), write: (v) => JSON.stringify(v) },
  })

  function save(value: SessionDraft): void {
    draft.value = { ...value }
  }

  function clear(): void {
    draft.value = null
  }

  // A session page was opened by a writer: that session is now the running one.
  // Same session again = keep what is stored (e.g. the Forgotten Realms text typed at creation).
  function track(session: GameSession): void {
    if (draft.value?.sessionId === session.session_id) return
    draft.value = {
      sessionId: session.session_id,
      campaignId: session.campaign_id,
      sessionNumber: session.session_number,
      title: session.title ?? '',
      realWorldLocation: session.real_world_location ?? '',
      forgottenRealms: session.in_game_location?.[0]?.name ?? '',
      notes: session.notes ?? '',
    }
  }

  return { draft, save, clear, track }
})
