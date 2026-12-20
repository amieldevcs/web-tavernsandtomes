import { ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchClasses, fetchRaces } from '@/api/rules'
import type { RuleClass, RuleRace, Ruleset } from '@/types/rules'

// Rules data (races, classes) cached per ruleset. It never changes while the app runs, so
// it's loaded once and reused by every picker, instead of fetched again on each visit.
export const useRulesStore = defineStore('rules', () => {
  const races = ref<Partial<Record<Ruleset, RuleRace[]>>>({})
  const classes = ref<Partial<Record<Ruleset, RuleClass[]>>>({})
  const loading = ref(false)
  const error = ref(false)

  // Loads both lists for a ruleset (in parallel). Safe to call repeatedly: a cached ruleset
  // returns right away. error stays true until a later call succeeds (the UI offers a retry).
  async function load(ruleset: Ruleset): Promise<void> {
    if (races.value[ruleset] && classes.value[ruleset]) return
    loading.value = true
    error.value = false
    try {
      const [r, c] = await Promise.all([fetchRaces(ruleset), fetchClasses(ruleset)])
      races.value[ruleset] = r
      classes.value[ruleset] = c
    } catch {
      error.value = true
    } finally {
      loading.value = false
    }
  }

  return { races, classes, loading, error, load }
})
