import { defineStore } from 'pinia'
import { useSessionStorage } from '@vueuse/core'

// The session just created by the New Session form on /game-sessions, carried over to
// /game-sessions/new (where its game_session_events get logged).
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

  return { draft, save, clear }
})
