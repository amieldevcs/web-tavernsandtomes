import api from '@/api/client'
import type {
  GameSession,
  GameSessionPayload,
  SessionEvent,
  SessionEventPayload,
  SessionNamedThing,
} from '@/types/session'

// Laravel API Resources wrap everything in { data: ... }; these helpers unwrap it.

// ---- Sessions ---------------------------------------------------------------------------

export async function listSessions(campaignId: string): Promise<GameSession[]> {
  const { data } = await api.get<{ data: GameSession[] }>(`/campaigns/${campaignId}/game-sessions`)
  return data.data
}

export async function getSession(sessionId: string): Promise<GameSession> {
  const { data } = await api.get<{ data: GameSession }>(`/game-sessions/${sessionId}`)
  return data.data
}

export async function createSession(campaignId: string, payload: GameSessionPayload): Promise<GameSession> {
  const { data } = await api.post<{ data: GameSession }>(`/campaigns/${campaignId}/game-sessions`, payload)
  return data.data
}

// Only what is sent changes. Once a session is done only an admin may.
export async function updateSession(sessionId: string, payload: Partial<GameSessionPayload>): Promise<GameSession> {
  const { data } = await api.patch<{ data: GameSession }>(`/game-sessions/${sessionId}`, payload)
  return data.data
}

// POST /game-sessions/{id}/finish: marks the session done (locked for non-admins).
export async function finishSession(sessionId: string): Promise<GameSession> {
  const { data } = await api.post<{ data: GameSession }>(`/game-sessions/${sessionId}/finish`)
  return data.data
}

// ---- Log lines --------------------------------------------------------------------------

export async function listEvents(sessionId: string): Promise<SessionEvent[]> {
  const { data } = await api.get<{ data: SessionEvent[] }>(`/game-sessions/${sessionId}/events`)
  return data.data
}

export async function createEvent(sessionId: string, payload: SessionEventPayload): Promise<SessionEvent> {
  const { data } = await api.post<{ data: SessionEvent }>(`/game-sessions/${sessionId}/events`, payload)
  return data.data
}

export async function updateEvent(
  sessionId: string,
  eventId: string,
  payload: Partial<SessionEventPayload>,
): Promise<SessionEvent> {
  const { data } = await api.patch<{ data: SessionEvent }>(`/game-sessions/${sessionId}/events/${eventId}`, payload)
  return data.data
}

export async function deleteEvent(sessionId: string, eventId: string): Promise<void> {
  await api.delete(`/game-sessions/${sessionId}/events/${eventId}`)
}

// Sends EVERY line id in the new order. 422 = our list is stale, reload.
export async function reorderEvents(sessionId: string, ids: string[]): Promise<SessionEvent[]> {
  const { data } = await api.put<{ data: SessionEvent[] }>(`/game-sessions/${sessionId}/events/order`, { ids })
  return data.data
}

// ---- NPCs met / in-game locations -------------------------------------------------------

export type NamedThingKind = 'npcs' | 'locations'

export async function attachNamedThing(
  sessionId: string,
  kind: NamedThingKind,
  payload: { name: string; notes?: string | null; type?: string | null },
): Promise<SessionNamedThing> {
  const { data } = await api.post<{ data: SessionNamedThing }>(`/game-sessions/${sessionId}/${kind}`, payload)
  return data.data
}

export async function detachNamedThing(sessionId: string, kind: NamedThingKind, id: string): Promise<void> {
  await api.delete(`/game-sessions/${sessionId}/${kind}/${id}`)
}
