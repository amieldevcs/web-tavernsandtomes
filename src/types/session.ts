// Shapes returned by the Laravel session API (GameSessionResource / GameSessionEventResource).

export const LOG_TYPES = ['general', 'combat', 'social', 'exploration', 'loot', 'quest', 'rest'] as const
export type LogType = (typeof LOG_TYPES)[number]

export const DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const
export type Die = (typeof DICE)[number]

// How many faces a die has ('d20' -> 20): the highest result it can roll (the lowest is 1).
export function dieFaces(die: Die): number {
  return Number(die.slice(1))
}

export interface LootItem {
  name: string
  quantity?: number | null
}

export interface InitiativeEntry {
  name: string
  roll: number
  modifier?: number | null
}

// Everything optional: each action only fills the keys it needs.
export interface EventDetails {
  // success: skill check passed (true) / failed (false)
  roll?: { die?: Die | null; result?: number | null; modifier?: number | null; purpose?: string | null; success?: boolean | null }
  spell?: { name: string; level?: number | null }
  target?: string | null
  destination?: string | null // Travel: where the party went
  recipient?: string | null // Loot "crafted": who received it
  damage?: number | null
  status?: string | null
  items_used?: string[]
  loot?: LootItem[]
  gold_delta?: number | null
  initiative?: InitiativeEntry[]
}

export interface SessionEvent {
  id: string
  session_id: string
  position: number
  log_type: LogType
  log_action: string
  log_characters: string | null
  note: string | null
  round: number | null
  details: EventDetails | null
  logged_at: string | null
  created_at: string | null
}

// What POST/PATCH .../events accept.
export interface SessionEventPayload {
  log_type: LogType
  log_action: string
  log_characters?: string | null
  note?: string | null
  round?: number | null
  details?: EventDetails | null
  logged_at?: string | null
}

// An NPC or an in-game location attached to a session.
export interface SessionNamedThing {
  id: string
  name: string
  type: string | null
  description: string | null
  notes: string | null
}

// in_progress = being played; done = finished with "Finish Session" and locked
// (only campaign admins can still change it).
export type SessionStatus = 'in_progress' | 'done'

export interface GameSession {
  session_id: string
  campaign_id: string
  session_number: number
  title: string | null
  status: SessionStatus
  session_date: string | null
  real_world_location: string | null
  session_gold: number // this session's own gold change (+/-)
  party_gold: number // running total at the end of this session (computed by the API)
  loot?: { name: string; quantity: number }[]
  events_count?: number
  in_game_location?: SessionNamedThing[]
  npcs?: SessionNamedThing[]
  session_participants: unknown[]
  session_summary: string | null
  ai_summary: string | null
  notes: string | null
}

// POST /campaigns/{id}/game-sessions. session_number is left to the server.
export interface GameSessionPayload {
  session_number?: number // leave out = server uses highest + 1
  title?: string | null
  notes?: string | null
  session_date: string
  real_world_location?: string | null
}
