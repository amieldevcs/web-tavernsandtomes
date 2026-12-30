// A roll in three boxes: what the die shows, the modifier, and the total. They always agree:
//   type the die   -> total = die + modifier
//   type the total -> die = total - modifier (players usually call out the total)
// `typed` remembers which one came from the player, so a modifier that arrives later (from the
// character sheet) moves the other one.
export interface RollFields {
  result: string
  modifier: string
  total: string
  typed: 'result' | 'total'
}
export const emptyRoll = (over: Partial<RollFields> = {}): RollFields => ({ result: '', modifier: '', total: '', typed: 'result', ...over })

// '' or a half-typed "-" = null.
export const toInt = (value: string | number | null | undefined): number | null => {
  const text = String(value ?? '').trim()
  if (text === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? Math.trunc(n) : null
}

export function setRoll(roll: RollFields, box: 'result' | 'modifier' | 'total', value: string): RollFields {
  const next: RollFields = { ...roll, [box]: value, typed: box === 'modifier' ? roll.typed : box }
  const modifier = toInt(next.modifier)
  if (next.typed === 'result') {
    const result = toInt(next.result)
    next.total = result === null ? '' : String(result + (modifier ?? 0))
  } else {
    const total = toInt(next.total)
    // Without a modifier nobody knows what the die showed, so that box stays empty.
    next.result = total === null || modifier === null ? '' : String(total - modifier)
  }
  return next
}

// A saved roll back in the boxes.
export function rollFrom(result?: number | null, modifier?: number | null, total?: number | null): RollFields {
  const text = (n?: number | null) => (n == null ? '' : String(n))
  const roll = emptyRoll({ modifier: text(modifier) })
  if (result != null) return setRoll(roll, 'result', text(result))
  return total != null ? setRoll(roll, 'total', text(total)) : roll
}

// What the die itself must have shown is 1 to its number of faces. The modifier explains a total
// that can't be right: "With +5, a d20 gives 6 to 25."
export function rollError(roll: RollFields, faces: number): string | null {
  const result = toInt(roll.result)
  if (result === null || (result >= 1 && result <= faces)) return null
  if (roll.typed === 'result') return `A d${faces} rolls 1 to ${faces}.`
  const modifier = toInt(roll.modifier) ?? 0
  return `With ${modifier < 0 ? modifier : `+${modifier}`}, a d${faces} gives ${1 + modifier} to ${faces + modifier}.`
}

// A critical hit rolls all the damage dice twice; the modifier counts once (PHB, "Critical Hits").
// "2d6 + 1d8" -> "4d6 + 2d8"
export const doubleDice = (dice: string): string => dice.replace(/(\d+)d(\d+)/g, (_, count, die) => `${Number(count) * 2}d${die}`)

// "1d8 + 4" -> dice "1d8", modifier 4. Only a number at the end; "2d8 + 1d6" is all dice.
export function splitDice(text: string): { dice: string; modifier: number | null } {
  const match = /^(.*?)\s*([+−-])\s*(\d+)$/.exec(text.trim())
  if (!match || !/\d+d\d+/.test(match[1]!)) return { dice: text.trim(), modifier: null }
  return { dice: match[1]!, modifier: match[2] === '+' ? Number(match[3]) : -Number(match[3]) }
}
