import api from '@/api/client'
import type { RuleClass, RuleRace, Ruleset } from '@/types/rules'

// Pickable races of one ruleset, sorted by name.
export async function fetchRaces(ruleset: Ruleset): Promise<RuleRace[]> {
  const { data } = await api.get<{ data: RuleRace[] }>('/rules/races', { params: { ruleset } })
  return data.data
}

// Classes of one ruleset, each with its subclasses nested.
export async function fetchClasses(ruleset: Ruleset): Promise<RuleClass[]> {
  const { data } = await api.get<{ data: RuleClass[] }>('/rules/classes', { params: { ruleset } })
  return data.data
}
