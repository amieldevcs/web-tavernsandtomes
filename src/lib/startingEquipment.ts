import type { StartingAnswer } from '@/types/character'
import type { StartingChoice, StartingItem } from '@/types/rules'

// The logic behind choosing starting items. Pure functions (see __tests__/startingEquipment.spec.ts).

// One choice while it's being filled in.
export interface StartingDraft {
  choice: number
  // false = a single option, which the character simply gets.
  open: boolean
  option: string | null
  // One slot per pick of the chosen option, null = still empty.
  picks: (number | null)[]
}

// A draft for every choice. Answers in `old` that still fit are kept, so going back to the step
// shows what was chosen.
export function startingDrafts(choices: StartingChoice[], old: StartingDraft[] = []): StartingDraft[] {
  return choices.map(({ choice, options }) => {
    const open = options.length > 1
    const before = old.find((d) => d.choice === choice)
    const option = open ? options.find((o) => o.option === before?.option && o.allowed) : options[0]
    return {
      choice,
      open,
      option: option?.option ?? null,
      picks: option?.picks.map((pick, i) => {
        const id = before?.option === option.option ? before.picks[i] : null
        return pick.options.some((o) => o.id === id) ? id! : null
      }) ?? [],
    }
  })
}

// 'empty' = the player chose nothing yet (what they simply get doesn't count).
export function startingProgress(drafts: StartingDraft[]): 'empty' | 'partial' | 'complete' {
  if (!drafts.some((d) => (d.open && d.option !== null) || d.picks.some((id) => id !== null))) return 'empty'
  return isComplete(drafts) ? 'complete' : 'partial'
}

export function isComplete(drafts: StartingDraft[]): boolean {
  return drafts.length > 0 && drafts.every((d) => d.option !== null && d.picks.every((id) => id !== null))
}

// What the API gets: everything, or nothing while it isn't finished.
export function startingAnswers(drafts: StartingDraft[]): StartingAnswer[] {
  if (startingProgress(drafts) !== 'complete') return []
  return drafts.map((d) => ({ choice: d.choice, option: d.option!, picks: d.picks.map((id) => id!) }))
}

// "20 × Arrow"
export function itemLabel(item: Pick<StartingItem, 'name' | 'quantity'>): string {
  return item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name
}

// True when the item catalog has everything on the list. Without it nothing can be given.
export function catalogReady(choices: StartingChoice[]): boolean {
  return choices.every((c) => c.options.every((o) =>
    [...o.items, ...o.packs.flatMap((p) => p.items)].every((i) => i.id !== null)
    && o.picks.every((p) => p.options.length > 0)))
}
