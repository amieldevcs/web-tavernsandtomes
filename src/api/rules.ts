import api from '@/api/client'
import type { RuleClass, RuleRace, Ruleset, StartingChoice, StartingEquipment } from '@/types/rules'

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

// What a class starts with. Race and subclass decide the "if proficient" options.
export async function fetchStartingEquipment(
  classId: number,
  raceId: number | null,
  subclassId: number | null,
): Promise<StartingEquipment> {
  const { data } = await api.get<{ data: StartingChoice[]; pack_items: StartingEquipment['packItems'] }>('/rules/starting-equipment', {
    params: { class_id: classId, race_id: raceId, subclass_id: subclassId }, // axios leaves null out
  })
  return { choices: data.data, packItems: data.pack_items }
}
