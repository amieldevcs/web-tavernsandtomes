// Button colours by MEANING instead of picking a neon at random.
//
// An intent says what the action does; its tones are the palette colours it may glow in.
// The first tone is the default. These lists mirror the --color-success / -secondary /
// -warning / -danger variables in src/assets/main.css (keep both in step).

// Every glow colour that has an .arcane-<name> class in main.css.
export const ARCANE_COLORS = [
  'pearl', 'cyan', 'red', 'blue', 'orange', 'black', 'purple', 'green', 'lime', 'shine', 'pink', 'crimson', 'gold', 'brown',
] as const
export type ArcaneColor = (typeof ARCANE_COLORS)[number]

export const INTENT_TONES = {
  success: ['shine', 'blue'], // save, create, confirm
  secondary: ['green', 'purple', 'cyan'], // edit, invite, navigate, cancel
  warning: ['orange', 'crimson'], // careful / hard to undo: start campaign, finish session
  danger: ['red', 'lime'], // destructive or battle: delete, remove, combat
} as const satisfies Record<string, readonly ArcaneColor[]>

export type Intent = keyof typeof INTENT_TONES
export const INTENTS = Object.keys(INTENT_TONES) as Intent[]

// A tone that belongs to the given intent (TypeScript checks it at the call site).
export type IntentTone<I extends Intent = Intent> = (typeof INTENT_TONES)[I][number]

// The glow colour a button ends up with:
//   1. an explicit arcaneColor wins (for CATEGORY colours, e.g. one colour per quick-log kind),
//   2. otherwise the tone, if it belongs to the intent,
//   3. otherwise the intent's main tone.
export function resolveArcaneColor(intent: Intent, tone?: string | null, override?: string | null): ArcaneColor {
  if (override && (ARCANE_COLORS as readonly string[]).includes(override)) return override as ArcaneColor
  const tones = INTENT_TONES[intent] as readonly string[]
  if (tone && tones.includes(tone)) return tone as ArcaneColor
  return tones[0] as ArcaneColor
}
