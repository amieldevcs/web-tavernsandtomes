import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { isAxiosError } from 'axios'
import {
  attachNamedThing,
  createEvent,
  deleteEvent,
  detachNamedThing,
  finishSession,
  getSession,
  listEvents,
  reorderEvents,
  updateEvent,
  type NamedThingKind,
} from '@/api/sessions'
import { aggregateLoot, computePartyGold } from '@/lib/sessionLog'
import type { GameSession, SessionEvent, SessionEventPayload } from '@/types/session'

// State of the ONE session page that is open. The quick-log panel, the log window and combat
// mode all read and write the same list of lines, so it lives in a store instead of being
// passed around as props/events through three levels of components.
export const useGameSessionStore = defineStore('gameSession', () => {
  const session = ref<GameSession | null>(null)
  const events = ref<SessionEvent[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const notFound = ref(false)

  // Same trick as the members list: ignore answers for a session we already left.
  let loadRequest = 0

  async function load(sessionId: string): Promise<void> {
    const requestId = ++loadRequest
    loading.value = true
    error.value = null
    notFound.value = false
    try {
      // Both requests at once: the header and the log are independent.
      const [s, e] = await Promise.all([getSession(sessionId), listEvents(sessionId)])
      if (requestId !== loadRequest) return
      session.value = s
      events.value = e
    } catch (err) {
      if (requestId !== loadRequest) return
      session.value = null
      events.value = []
      const status = isAxiosError(err) ? err.response?.status : undefined
      notFound.value = status === 404 || status === 403
      error.value = notFound.value ? 'This session does not exist or is not in your campaign.' : 'Could not load the session.'
    } finally {
      if (requestId === loadRequest) loading.value = false
    }
  }

  async function reloadEvents(): Promise<void> {
    if (!session.value) return
    events.value = await listEvents(session.value.session_id)
  }

  // Computed locally (same rules as Laravel) so the header reacts instantly.
  // Gold carried in from earlier sessions = what the API said the total was, minus this
  // session's own part. Adding our live lines back on top keeps the header instant.
  const goldBefore = computed(() => (session.value ? session.value.party_gold - session.value.session_gold : 0))
  const partyGold = computed(() => computePartyGold(goldBefore.value, events.value))
  const loot = computed(() => aggregateLoot(events.value))

  function requireSession(): GameSession {
    if (!session.value) throw new Error('No session loaded')
    return session.value
  }

  async function addEvent(payload: SessionEventPayload): Promise<SessionEvent> {
    const created = await createEvent(requireSession().session_id, payload)
    events.value.push(created)
    return created
  }

  async function editEvent(id: string, payload: Partial<SessionEventPayload>): Promise<SessionEvent> {
    const updated = await updateEvent(requireSession().session_id, id, payload)
    events.value = events.value.map((e) => (e.id === id ? updated : e))
    return updated
  }

  async function removeEvent(id: string): Promise<void> {
    await deleteEvent(requireSession().session_id, id)
    events.value = events.value.filter((e) => e.id !== id)
  }

  // Optimistic: show the new order immediately, roll back if the API refuses.
  // Rethrows so the caller can show a message (and reload on 422).
  async function reorder(newOrder: SessionEvent[]): Promise<void> {
    const previous = events.value
    events.value = newOrder
    try {
      events.value = await reorderEvents(
        requireSession().session_id,
        newOrder.map((e) => e.id),
      )
    } catch (err) {
      events.value = previous
      throw err
    }
  }

  async function attach(kind: NamedThingKind, name: string): Promise<void> {
    const s = requireSession()
    const thing = await attachNamedThing(s.session_id, kind, { name })
    const key = kind === 'npcs' ? 'npcs' : 'in_game_location'
    const list = (s[key] ?? []).filter((t) => t.id !== thing.id)
    s[key] = [...list, thing].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function detach(kind: NamedThingKind, id: string): Promise<void> {
    const s = requireSession()
    await detachNamedThing(s.session_id, kind, id)
    const key = kind === 'npcs' ? 'npcs' : 'in_game_location'
    s[key] = (s[key] ?? []).filter((t) => t.id !== id)
  }

  // Finish Session: the API marks it done; keep our copy in step so the page locks at once.
  async function finish(): Promise<void> {
    session.value = await finishSession(requireSession().session_id)
  }

  function reset(): void {
    loadRequest++
    session.value = null
    events.value = []
    error.value = null
    notFound.value = false
    loading.value = false
  }

  return {
    session, events, loading, error, notFound, goldBefore, partyGold, loot,
    load, reloadEvents, addEvent, editEvent, removeEvent, reorder, attach, detach, finish, reset,
  }
})
