import type { Coin, CoinCounts } from '@/lib/money'
import type { AbilityKey } from '@/types/character'

// Shapes returned by the Laravel session API (GameSessionResource / GameSessionEventResource).

export const LOG_TYPES = ['general', 'combat', 'social', 'exploration', 'loot', 'quest', 'rest'] as const
export type LogType = (typeof LOG_TYPES)[number]

export const DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const
export type Die = (typeof DICE)[number]

// How many faces a die has ('d20' -> 20): the highest result it can roll (the lowest is 1).
export function dieFaces(die: Die): number {
  return Number(die.slice(1))
}

// An item in a log line. The API links the name to a real item and fills in the rest.
export interface LootItem {
  name: string
  quantity?: number | null
  item_id?: number | null
  magic_type_id?: number | null
  bonus?: number
  value_cp?: number | null // of one
  is_magical?: boolean
  requires_attunement?: boolean
}

export interface InitiativeEntry {
  name: string
  roll: number
  modifier?: number | null
  is_enemy?: boolean
}

// One roller of a group: everybody makes a Dexterity save.
export interface GroupRoll {
  name: string
  result?: number | null
  modifier?: number | null
  total?: number | null
  success?: boolean | null
}

// Everything optional: each action only fills the keys it needs.
export interface EventDetails {
  // success: skill check passed (true) / failed (false)
  // total is only there when just the total was called out; then nobody knows the die (result)
  roll?: { die?: Die | null; result?: number | null; modifier?: number | null; total?: number | null; dc?: number | null; purpose?: string | null; success?: boolean | null }
  // rounds: how long it lasts. effect is missing in older lines
  spell?: { name: string; level?: number | null; ritual?: boolean; concentration?: boolean; rounds?: number | null; effect?: 'damage' | 'healing' | 'buff' | 'other' }
  save?: { ability?: AbilityKey | null; dc?: number | null; success?: boolean | null } // the target's
  weapon?: string | null
  critical?: boolean
  damage_roll?: { dice?: string | null; result?: number | null; modifier?: number | null; type?: string | null }
  healing?: number | null
  group?: { purpose: string; dc?: number | null; on_success?: string | null; on_fail?: string | null }
  group_rolls?: GroupRoll[]
  target?: string | null
  destination?: string | null // Travel: where the party went
  recipient?: string | null // older "crafted" lines: who received it (now to_character)
  damage?: number | null
  status?: string | null
  items_used?: string[]
  loot?: LootItem[] // came in, to to_character
  items?: LootItem[] // went out, from from_character
  from_character?: number | null // a character's id; none = the party inventory
  to_character?: number | null
  to_npc?: string | null // given to an NPC: gone from the inventory
  from_name?: string // the names are added by the API
  to_name?: string
  gold_delta?: number | null // in gp; 0.1 = a silver piece
  gold_coin?: Coin // the coin it was typed in; none = gold
  gold_character?: number | null // whose purse; none = the party's
  gold_name?: string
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
  party_coins?: CoinCounts // the same as coins; not in the list of sessions
  loot?: { name: string; quantity: number }[]
  events_count?: number
  in_game_location?: SessionNamedThing[]
  npcs?: SessionNamedThing[]
  session_participants?: number[] // ids of the characters present; empty = not written down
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
  participants?: number[] // character ids
}
