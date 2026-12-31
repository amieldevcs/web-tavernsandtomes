import { computed } from 'vue'
import { useParty } from '@/composables/useParty'
import { deriveCombat } from '@/lib/combat'
import { useGameSessionStore } from '@/stores/gameSession'

export interface Fighter {
  name: string
  characterId: number | null
  avatarUrl: string | null
  isEnemy: boolean
  absent: boolean // not at the table this session
  initiative: number | null // null = not in the fight
}

// Everybody a quick log can be about: the party, and in combat the enemies as well. In a fight
// they stand in initiative order, so the next one to act is the next one in the row.
export function useFighters() {
  const store = useGameSessionStore()
  const { party } = useParty()

  const combat = computed(() => deriveCombat(store.events))

  const fighters = computed<Fighter[]>(() => {
    const present = store.session?.session_participants ?? []
    const order = combat.value.initiative
    const members = party.value.map((p): Fighter => ({
      name: p.name, characterId: p.characterId, avatarUrl: p.avatarUrl, isEnemy: false,
      // Sessions from before this was saved have an empty list: then everybody counts as present.
      absent: present.length > 0 && p.characterId !== null && !present.includes(p.characterId),
      initiative: order.find((o) => !o.is_enemy && o.name === p.name)?.total ?? null,
    }))
    const enemies = order.filter((o) => o.is_enemy)
      .map((o): Fighter => ({ name: o.name, characterId: null, avatarUrl: null, isEnemy: true, absent: false, initiative: o.total }))
    // Ties are settled in sortInitiative, so the place in that list counts, not the number.
    const place = (f: Fighter) => {
      const i = order.findIndex((o) => o.name === f.name && !!o.is_enemy === f.isEnemy)
      return i < 0 ? order.length + (f.absent ? 1 : 0) : i
    }
    return [...members, ...enemies].sort((a, b) => place(a) - place(b))
  })

  return { combat, fighters }
}
