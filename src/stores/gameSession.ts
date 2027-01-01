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
  updateSession,
  type NamedThingKind,
} from '@/api/sessions'
import { computePartyGold } from '@/lib/sessionLog'
import { useInventoryStore } from '@/stores/inventory'
import type { EventDetails, GameSession, GameSessionPayload, SessionEvent, SessionEventPayload } from '@/types/session'

// State of the ONE session page that is open. The quick-log panel, the log window and combat
// mode all read and write the same list of lines, so it lives in a store instead of being
// passed around as props/events through three levels of components.
export const useGameSessionStore = defineStore('gameSession', () => {
  const session = ref<GameSession | null>(null)
  const events = ref<SessionEvent[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const notFound = ref(false)
  const inventory = useInventoryStore()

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
      // Party gold without this log's lines: what was carried in, plus anything written in the
      // ledger by hand. Adding our live lines back on top keeps the header instant.
      goldBase.value = s.party_gold - computePartyGold(0, e)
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

  // Every monster that was in a fight this session, also after it's over: the log draws them differently.
  const enemyNames = computed(() => new Set(events.value.flatMap((e) => (e.details?.initiative ?? []).filter((i) => i.is_enemy).map((i) => i.name))))

  // Computed locally (same rules as Laravel) so the header reacts instantly.
  const goldBase = ref(0)
  const partyGold = computed(() => computePartyGold(goldBase.value, events.value))

  // Which coins that is. Paying may break a bigger coin, so only the API knows: it's asked again
  // after every line about gold.
  const partyCoins = computed(() => session.value?.party_coins ?? {})
  async function refreshCoins(): Promise<void> {
    const id = session.value?.session_id
    if (!id) return
    // The line itself is saved, so a failure here only leaves the old coins until the next one.
    const fresh = await getSession(id).catch(() => null)
    if (fresh && session.value?.session_id === id) session.value.party_coins = fresh.party_coins
  }

  // Lines about items or gold change the inventory. An item nobody had heard of is now in the
  // compendium as well, so the pickers must know it.
  function refreshInventory(...details: (EventDetails | null | undefined)[]): void {
    if (!details.some((d) => d?.loot || d?.items || d?.gold_delta)) return
    inventory.load()
    if (details.some((d) => d?.gold_delta)) refreshCoins()
    const known = new Set(inventory.compendium.map((i) => i.id))
    if (details.some((d) => d?.loot?.some((i) => i.item_id && !known.has(i.item_id)))) inventory.loadCompendium(true)
  }

  function requireSession(): GameSession {
    if (!session.value) throw new Error('No session loaded')
    return session.value
  }

  async function addEvent(payload: SessionEventPayload): Promise<SessionEvent> {
    const created = await createEvent(requireSession().session_id, payload)
    events.value.push(created)
    refreshInventory(created.details)
    return created
  }

  async function editEvent(id: string, payload: Partial<SessionEventPayload>): Promise<SessionEvent> {
    const updated = await updateEvent(requireSession().session_id, id, payload)
    const before = events.value.find((e) => e.id === id)
    events.value = events.value.map((e) => (e.id === id ? updated : e))
    refreshInventory(before?.details, updated.details)
    return updated
  }

  async function removeEvent(id: string): Promise<void> {
    await deleteEvent(requireSession().session_id, id)
    const before = events.value.find((e) => e.id === id)
    events.value = events.value.filter((e) => e.id !== id)
    refreshInventory(before?.details)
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

  // The details of the session itself: who was there, where it was played.
  async function update(payload: Partial<GameSessionPayload>): Promise<void> {
    const id = requireSession().session_id
    const updated = await updateSession(id, payload)
    if (session.value?.session_id === id) session.value = updated // not when another one was opened meanwhile
  }

  // Both locations of the banner. Does nothing when nothing changed, so it can be called at any time.
  // The one in the Forgotten Realms is a place of the campaign, linked to the session: another name
  // is another place, so the old link goes. New one first: a failure leaves the old one standing.
  // Returns whether there was something to save.
  async function saveLocations(realWorld: string, inGame: string): Promise<boolean> {
    const s = requireSession()
    const [real, name] = [realWorld.trim(), inGame.trim()]
    const old = s.in_game_location?.[0]
    const moved = name.toLowerCase() !== (old?.name ?? '').toLowerCase()
    if (!moved && real === (s.real_world_location ?? '')) return false
    // By id, and not through attach(): the page may be left while this is still saving.
    if (moved && name) await attachNamedThing(s.session_id, 'locations', { name })
    if (moved && old) await detachNamedThing(s.session_id, 'locations', old.id)
    const updated = await updateSession(s.session_id, { real_world_location: real || null })
    if (session.value?.session_id === s.session_id) session.value = updated
    return true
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
    session, events, loading, error, notFound, partyGold, partyCoins, enemyNames,
    load, reloadEvents, addEvent, editEvent, removeEvent, reorder, attach, detach, update, saveLocations, finish, reset,
  }
})
