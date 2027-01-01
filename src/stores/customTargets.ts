import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'
import { useGameSessionStore } from '@/stores/gameSession'

// Targets somebody typed themselves: a bandit, a door, the innkeeper. Mostly random NPCs, so they
// stay in this browser and never reach the database. They belong to one session and go away when it
// is finished, when somebody deletes them, or a day after they were last used (a session that
// nobody finishes would keep them forever).
interface CustomTarget { name: string; sessionId: string; usedAt: number }

export const TARGET_LIFETIME = 24 * 60 * 60 * 1000

export const useCustomTargetsStore = defineStore('customTargets', () => {
  const game = useGameSessionStore()
  const saved = useLocalStorage<CustomTarget[]>('tt.customTargets', [])

  const alive = (t: CustomTarget) => Date.now() - t.usedAt < TARGET_LIFETIME
  saved.value = saved.value.filter(alive)

  const here = (t: CustomTarget) => t.sessionId === game.session?.session_id
  const same = (t: CustomTarget, name: string) => here(t) && t.name.toLowerCase() === name.toLowerCase()

  const names = computed(() => saved.value.filter((t) => here(t) && alive(t)).map((t) => t.name))

  // Also for one that is there already: using it starts its day again.
  function add(name: string): void {
    const sessionId = game.session?.session_id
    if (!sessionId) return
    saved.value = [...saved.value.filter((t) => alive(t) && !same(t, name)), { name, sessionId, usedAt: Date.now() }]
  }
  const remove = (name: string) => { saved.value = saved.value.filter((t) => !same(t, name)) }
  const clear = (sessionId: string) => { saved.value = saved.value.filter((t) => t.sessionId !== sessionId) }

  return { names, add, remove, clear }
})
