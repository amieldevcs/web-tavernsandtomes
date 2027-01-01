import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import {
  faCampground,
  faCoins,
  faCrosshairs,
  faDiceSix,
  faFlagCheckered,
  faHandHolding,
  faHeartCrack,
  faHourglassEnd,
  faMapLocationDot,
  faMugHot,
  faPencil,
  faToolbox,
  faUsers,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons'
import type { ItemChoice } from '@/types/inventory'
import type { AbilityKey } from '@/types/character'
import type { Die, EventDetails, GroupRoll, LogType, LootItem, SessionEvent, SessionEventPayload } from '@/types/session'
import { DICE, dieFaces } from '@/types/session'
import { ABILITIES, SKILLS } from '@/lib/abilities'
import type { Coin } from '@/lib/money'
import { NARRATOR, WHOLE_PARTY } from '@/lib/characters'
import { COMBAT_END, COMBAT_START, EFFECT_END, NEXT_ROUND } from '@/lib/combat'
import { emptyRoll, rollError, rollFrom, toInt, type RollFields } from '@/lib/rolls'

export { toInt }

// ---------------------------------------------------------------------------------------
// Quick-log configuration. WHICH fields and actions each quick log has is data, not
// template logic: to add a kind or an action, add an entry here and the form renders it.
// ---------------------------------------------------------------------------------------

export type QuickLogKind = 'travel' | 'loot' | 'items' | 'skill_check' | 'group_roll' | 'story' | 'attack' | 'cast_spell' | 'status'

// Groups of inputs the form knows how to render.
export type FieldGroup =
  | 'destination'
  | 'items' // come in: chosen from the compendium, or typed
  | 'stock' // go out: chosen from what somebody has
  | 'from'
  | 'to'
  | 'gold'
  | 'purpose'
  | 'roll'
  | 'dc'
  | 'outcome'
  | 'weapon'
  | 'target'
  | 'spell'
  | 'save' // what the target rolled against a spell
  | 'damage'
  | 'healing'
  | 'duration'
  | 'status'
  | 'group' // one roll each

// party    = optional; nobody picked means the whole party
// required = one character must be picked
// group    = any number of them, each with a roll
// narrator = optional; nobody picked means the narrator (notes: roleplay, or the DM's story)
export type CharacterMode = 'party' | 'required' | 'group' | 'narrator'

// Colours ArcaneButton and Badge both understand.
export type ArcaneColor = 'blue' | 'red' | 'green' | 'purple' | 'cyan' | 'orange' | 'pearl' | 'lime' | 'gold' | 'brown'

export interface ActionOption {
  value: string // stored as log_action
  label: string // shown in the dropdown AND in the log line
  gold?: 'gained' | 'spent' // sign of details.gold_delta
  by?: string // what the character did: "Looted by"
  fields?: FieldGroup[] // extra fields only this action has
  only?: FieldGroup[] // these instead of the kind's own fields
  old?: boolean // only in saved lines, not offered for a new one
}

export interface QuickLogKindConfig {
  label: string
  icon: IconDefinition
  color: ArcaneColor
  logType: LogType // outside combat; in combat every line is 'combat'
  actions?: ActionOption[] // no list = log_action is the kind itself
  fields: FieldGroup[]
  character: CharacterMode
  noteLabel: string
  notePlaceholder: string
  noteRequired?: boolean // story notes ARE the note
  enemies?: boolean // in combat the monsters can do it too
}

export const QUICK_LOG_KINDS: Record<QuickLogKind, QuickLogKindConfig> = {
  travel: {
    label: 'Travel',
    icon: faMapLocationDot,
    color: 'blue',
    logType: 'exploration',
    actions: [
      { value: 'arrived', label: 'Arrived' },
      { value: 'walked_to', label: 'Walked to' },
      { value: 'traveled_to', label: 'Traveled to' },
      { value: 'teleported', label: 'Teleported' },
      { value: 'entered', label: 'Entered' },
    ],
    fields: ['destination'],
    character: 'party',
    noteLabel: 'Notes',
    notePlaceholder: 'Anything worth remembering about the trip',
  },
  loot: {
    label: 'Loot & Gold',
    icon: faToolbox,
    color: 'gold',
    logType: 'loot',
    actions: [
      { value: 'looted', label: 'Looted', gold: 'gained', by: 'Looted by' },
      { value: 'received', label: 'Received', gold: 'gained', by: 'Received by' },
      { value: 'purchased', label: 'Purchased', gold: 'spent', by: 'Bought by' },
      { value: 'crafted', label: 'Crafted', gold: 'spent', by: 'Crafted by' },
      // Just money: rooms, bribes, taxes.
      { value: 'spent', label: 'Spent', gold: 'spent', by: 'Paid by', only: ['gold'] },
      // From when gold had its own tab. Now it's Received, without an item.
      { value: 'gold_received', label: 'Received', gold: 'gained', by: 'Received by', only: ['gold'], old: true },
    ],
    // No "To": whoever looted it has it, and what the party loots is in the party inventory.
    fields: ['items', 'gold'],
    character: 'party',
    noteLabel: 'Notes',
    notePlaceholder: 'Where it came from, or what it was for…',
  },
  items: {
    label: 'Items',
    icon: faHandHolding,
    color: 'brown',
    logType: 'loot',
    actions: [
      { value: 'used', label: 'Used' },
      { value: 'gave', label: 'Gave', fields: ['to'] },
      { value: 'sold', label: 'Sold', gold: 'gained', fields: ['gold'] },
    ],
    fields: ['from', 'stock'],
    character: 'party',
    noteLabel: 'Notes',
    notePlaceholder: 'What it did, who bought it…',
  },
  skill_check: {
    label: 'Skill Check',
    icon: faDiceSix,
    color: 'purple',
    logType: 'general',
    fields: ['purpose', 'dc', 'roll', 'outcome'],
    character: 'required',
    enemies: true,
    noteLabel: 'Notes',
    notePlaceholder: 'What the roll was for',
  },
  group_roll: {
    label: 'Group Roll',
    icon: faUsers,
    color: 'blue',
    logType: 'general',
    fields: ['purpose', 'dc', 'group'],
    character: 'group',
    enemies: true,
    noteLabel: 'Notes',
    notePlaceholder: 'Dragon breath, a collapsing bridge…',
  },
  story: {
    label: 'Notes',
    icon: faPencil,
    color: 'pearl',
    logType: 'general',
    fields: [],
    character: 'narrator',
    noteLabel: 'What happened?',
    notePlaceholder: 'The innkeeper slid a sealed letter across the bar…',
    noteRequired: true,
  },
  attack: {
    label: 'Attack',
    icon: faCrosshairs,
    color: 'red',
    logType: 'combat',
    fields: ['weapon', 'target', 'roll', 'outcome', 'damage'],
    character: 'required',
    enemies: true,
    noteLabel: 'Notes',
    notePlaceholder: 'Sneak attack, advantage…',
  },
  cast_spell: {
    label: 'Cast Spell',
    icon: faWandMagicSparkles,
    color: 'cyan',
    logType: 'combat',
    fields: ['spell', 'target'], // the rest depends on the spell, see fieldsOf()
    character: 'required',
    enemies: true,
    noteLabel: 'Notes',
    notePlaceholder: 'What it looked like, what it changed…',
  },
  status: {
    label: 'Status',
    icon: faHeartCrack,
    color: 'orange',
    logType: 'combat',
    fields: ['status', 'damage'],
    character: 'required',
    enemies: true,
    noteLabel: 'Notes',
    notePlaceholder: 'Save DC, how long it lasts…',
  },
}

// The quick-log buttons outside and inside combat. Group Roll is opened from Skill Check.
export const NORMAL_KINDS: QuickLogKind[] = ['story', 'skill_check', 'cast_spell', 'items', 'loot', 'travel']
export const COMBAT_KINDS: QuickLogKind[] = ['attack', 'story', 'skill_check', 'cast_spell', 'status', 'items']

// The button a quick log belongs to.
export const tabOf = (kind: QuickLogKind): QuickLogKind => (kind === 'group_roll' ? 'skill_check' : kind)

export function isQuickLogKind(value: string): value is QuickLogKind {
  return value in QUICK_LOG_KINDS
}

export function actionOption(kind: QuickLogKind, action: string): ActionOption | undefined {
  return QUICK_LOG_KINDS[kind].actions?.find((a) => a.value === action)
}

// Fields to show = the kind's own + the chosen action's extras (e.g. "To" for gave).
export function fieldsFor(kind: QuickLogKind, action: string): FieldGroup[] {
  const option = actionOption(kind, action)
  return option?.only ?? [...QUICK_LOG_KINDS[kind].fields, ...(option?.fields ?? [])]
}

// The same for a form that is being filled in: an attack that missed has no damage, and what a
// spell needs depends on the spell.
export function fieldsOf(form: QuickLogForm): FieldGroup[] {
  const fields = fieldsFor(form.kind, form.action)
  if (form.kind === 'attack') return form.outcome === 'fail' ? fields.filter((f) => f !== 'damage') : fields
  if (form.kind !== 'cast_spell') return fields
  const missed = form.versus === 'attack' && form.outcome === 'fail'
  // How long it lasts can always be written down: Spirit Guardians does damage AND stays.
  const result: Record<SpellEffect, FieldGroup[]> = { damage: ['duration', 'damage'], healing: ['duration', 'healing'], buff: ['duration'], other: ['duration'] }
  return [
    ...fields,
    ...(form.versus === 'attack' ? ['roll', 'outcome'] as const : form.versus === 'save' ? ['save'] as const : []),
    ...(missed ? [] : result[form.effect]),
  ]
}

// Which quick log wrote a line. null = a line the form can't edit (e.g. "Campaign started",
// combat start/end), which then only gets Delete.
export function kindOfEvent(event: Pick<SessionEvent, 'log_action'>): QuickLogKind | null {
  for (const kind of Object.keys(QUICK_LOG_KINDS) as QuickLogKind[]) {
    if (QUICK_LOG_KINDS[kind].actions?.some((a) => a.value === event.log_action)) return kind
  }
  return isQuickLogKind(event.log_action) ? event.log_action : null
}

// ---------------------------------------------------------------------------------------
// Form state <-> API payload
// ---------------------------------------------------------------------------------------

export interface ItemRow {
  item: ItemChoice | null // null = nothing chosen yet
  quantity: string
}

// What a spell does, and what decides whether it works.
export type SpellEffect = 'damage' | 'healing' | 'buff' | 'other'
export type SpellVersus = 'attack' | 'save' | 'none'

// One roller of a group.
export interface GroupRow {
  name: string
  roll: RollFields
  outcome: '' | 'pass' | 'fail'
}

// Inputs are strings ('' = empty) because that's what <input> gives us; we convert on submit.
export interface QuickLogForm {
  kind: QuickLogKind
  action: string
  character: string // '' = nobody picked
  destination: string
  items: ItemRow[]
  from: number | null // whose inventory: a character's id, null = the party
  to: number | null
  toNpc: string | null // the name of an NPC instead of `to`; '' = an NPC, name still to be typed
  gold: number | null // in copper, positive; the action decides the sign
  goldCoin: Coin // the coin it was typed in
  goldCharacter: number | null // whose purse, null = the party
  purpose: string
  dc: string
  die: Die
  roll: RollFields
  outcome: '' | 'pass' | 'fail' | 'crit' // for an attack: hit, miss, critical hit
  weapon: string
  target: string // several with commas: "Goblin 1, Goblin 2"
  spellName: string
  spellLevel: string
  ritual: boolean
  effect: SpellEffect
  versus: SpellVersus
  saveAbility: AbilityKey
  saveDc: string
  saved: '' | 'pass' | 'fail'
  concentration: boolean
  rounds: string
  damageDice: string
  damage: RollFields // also the hit points of a healing spell
  damageType: string
  group: GroupRow[]
  onSuccess: string
  onFail: string
  status: string
  note: string
}

export function emptyForm(kind: QuickLogKind = 'travel'): QuickLogForm {
  return {
    kind,
    action: QUICK_LOG_KINDS[kind].actions?.[0]?.value ?? kind,
    character: '',
    destination: '',
    items: [{ item: null, quantity: '1' }],
    from: null,
    to: null,
    toNpc: null,
    gold: null,
    goldCoin: 'gp',
    goldCharacter: null,
    purpose: '',
    dc: '',
    die: 'd20',
    roll: emptyRoll(),
    outcome: '',
    weapon: '',
    target: '',
    spellName: '',
    spellLevel: '',
    ritual: false,
    effect: 'damage',
    versus: 'none',
    saveAbility: 'dex',
    saveDc: '',
    saved: '',
    concentration: false,
    rounds: '',
    damageDice: '',
    damage: emptyRoll(),
    damageType: '',
    group: [],
    onSuccess: '',
    onFail: '',
    status: '',
    note: '',
  }
}

// Who really rolled in a group: an empty row is somebody who didn't have to.
const rolledRows = (form: QuickLogForm) => form.group.filter((r) => r.outcome || toInt(r.roll.total) !== null)

// What the boxes of a roll save. The total only when the die is unknown: otherwise it can be
// worked out, and two numbers that say the same thing can end up disagreeing.
function rollDetails(roll: RollFields): { result?: number; modifier?: number | null; total?: number } | null {
  const [result, modifier, total] = [toInt(roll.result), toInt(roll.modifier), toInt(roll.total)]
  if (result !== null) return { result, modifier }
  return total === null ? null : { ...(modifier !== null && { modifier }), total }
}

// Only what says something: a row without a price or a magic bonus doesn't send them.
const cleanRows = (rows: ItemRow[]): LootItem[] =>
  rows.flatMap(({ item, quantity }) => {
    if (!item?.name.trim()) return []
    const { name, ...rest } = item
    const known = Object.entries(rest).filter(([, value]) => value !== null && value !== 0 && value !== false)
    return [{ name: name.trim(), quantity: toInt(quantity) ?? 1, ...Object.fromEntries(known) }]
  })

const choiceFrom = (row: LootItem): ItemChoice => ({
  name: row.name,
  item_id: row.item_id ?? null,
  magic_type_id: row.magic_type_id ?? null,
  bonus: row.bonus ?? 0,
  value_cp: row.value_cp ?? null,
  is_magical: !!row.is_magical,
  requires_attunement: !!row.requires_attunement,
})

export interface PayloadOptions {
  combat?: boolean // in combat every line is log_type 'combat'
  round?: number | null
}

// Builds the API payload. Only the fields VISIBLE for the kind/action are read, so a value
// chosen before switching action (e.g. "To" before leaving Gave) never sneaks in.
export function buildPayload(form: QuickLogForm, options: PayloadOptions = {}): SessionEventPayload {
  const config = QUICK_LOG_KINDS[form.kind]
  const groups = fieldsOf(form)
  const has = (g: FieldGroup) => groups.includes(g)
  const details: EventDetails = {}

  if (has('destination') && form.destination.trim()) details.destination = form.destination.trim()

  if (!has('group') && (has('roll') || has('purpose') || has('outcome'))) {
    const roll: NonNullable<EventDetails['roll']> = {}
    const rolled = has('roll') ? rollDetails(form.roll) : null
    if (rolled) Object.assign(roll, { die: form.die }, rolled)
    if (has('dc') && toInt(form.dc) !== null) roll.dc = toInt(form.dc)
    if (has('purpose') && form.purpose.trim()) roll.purpose = form.purpose.trim()
    if (has('outcome') && form.outcome) roll.success = form.outcome !== 'fail'
    if (Object.keys(roll).length) details.roll = roll
    if (has('outcome') && form.outcome === 'crit') details.critical = true
  }

  if (has('group')) {
    details.group = { purpose: form.purpose.trim() }
    if (toInt(form.dc) !== null) details.group.dc = toInt(form.dc)
    if (form.onSuccess.trim()) details.group.on_success = form.onSuccess.trim()
    if (form.onFail.trim()) details.group.on_fail = form.onFail.trim()
    details.group_rolls = rolledRows(form).map(({ name, roll, outcome }): GroupRoll => ({
      name, ...rollDetails(roll), ...(outcome && { success: outcome === 'pass' }),
    }))
  }

  if (has('weapon') && form.weapon.trim()) details.weapon = form.weapon.trim()
  if (has('spell') && form.spellName.trim()) {
    const rounds = has('duration') ? toInt(form.rounds) : null
    details.spell = {
      name: form.spellName.trim(), level: toInt(form.spellLevel), effect: form.effect,
      ...(form.ritual && !options.combat && { ritual: true }), ...(form.concentration && { concentration: true }), ...(rounds !== null && { rounds }),
    }
  }
  if (has('save')) {
    details.save = { ability: form.saveAbility }
    if (toInt(form.saveDc) !== null) details.save.dc = toInt(form.saveDc)
    if (form.saved) details.save.success = form.saved === 'pass'
  }
  if (has('target') && form.target.trim()) details.target = form.target.trim()
  if (has('damage') || has('healing')) {
    const points = toInt(form.damage.total)
    if (points !== null) {
      details[has('healing') ? 'healing' : 'damage'] = points
      const modifier = toInt(form.damage.modifier)
      const how = {
        ...(form.damageDice.trim() && { dice: form.damageDice.trim() }),
        // Only the total: nothing to add about how it was rolled.
        ...(modifier !== null && { modifier, ...(toInt(form.damage.result) !== null && { result: toInt(form.damage.result) }) }),
        ...(form.damageType.trim() && !has('healing') && { type: form.damageType.trim() }),
      }
      if (Object.keys(how).length) details.damage_roll = how
    }
  }
  if (has('status') && form.status.trim()) details.status = form.status.trim()

  const items = has('items') || has('stock') ? cleanRows(form.items) : []
  if (items.length) {
    details[has('stock') ? 'items' : 'loot'] = items
    if (has('from') && form.from !== null) details.from_character = form.from
    // Loot has no "To" to choose; the form follows the character (see QuickLogPanel).
    if (has('to') && form.toNpc !== null) details.to_npc = form.toNpc.trim()
    else if ((has('to') || has('items')) && form.to !== null) details.to_character = form.to
  }
  if (has('gold') && form.gold) {
    // Spent gold is stored negative so party gold = sum of every gold_delta. In gp, like the log shows it.
    details.gold_delta = (actionOption(form.kind, form.action)?.gold === 'spent' ? -1 : 1) * Math.abs(form.gold) / 100
    if (form.goldCoin !== 'gp') details.gold_coin = form.goldCoin
    if (form.goldCharacter !== null) details.gold_character = form.goldCharacter
  }

  const character = form.character.trim()

  return {
    log_type: options.combat ? 'combat' : config.logType,
    log_action: form.action,
    log_characters: config.character === 'group' ? WHOLE_PARTY
      : character || (config.character === 'party' ? WHOLE_PARTY : config.character === 'narrator' ? NARRATOR : null),
    note: form.note.trim() || null,
    round: options.round ?? null,
    // null (not {}) when nothing was filled, so "details" is cleared on edit.
    details: Object.keys(details).length ? details : null,
  }
}

// Client-side checks, so the obvious mistakes are caught before a round trip.
// The API still validates everything (its 422 messages land on the same keys).
// Choices for a skill check's "Purpose / Skill" (searchable dropdown in the quick log).
// Stored as the label text in details.roll.purpose, so older free-text lines still read fine.
export const PURPOSE_OPTIONS: readonly { label: string; hint: string }[] = [
  ...SKILLS.map((s) => ({ label: s.label, hint: s.ability.toUpperCase() })),
  ...ABILITIES.map((a) => ({ label: `${a.label} check`, hint: 'Ability' })),
  ...ABILITIES.map((a) => ({ label: `${a.label} save`, hint: 'Saving throw' })),
  { label: 'Initiative', hint: 'DEX' },
  { label: 'Death save', hint: 'Saving throw' },
]

// Gold of the party without an item: + received, - spent.
export function goldPayload(copper: number, note: string, options: PayloadOptions = {}, coin: Coin = 'gp'): SessionEventPayload {
  return buildPayload({ ...emptyForm('loot'), action: copper < 0 ? 'spent' : 'received', gold: Math.abs(copper), goldCoin: coin, note }, options)
}

// A loot line without one of its items. null = nothing is left of it, so the line itself can go.
export function withoutLoot(event: SessionEvent, index: number): SessionEventPayload | null {
  const form = formFromEvent(event)
  const items = form?.items.filter((_, i) => i !== index) ?? []
  if (!form || (!items.length && !form.gold)) return null
  return buildPayload({ ...form, items }, { combat: event.log_type === 'combat', round: event.round })
}

export function validateForm(form: QuickLogForm): Record<string, string> {
  const config = QUICK_LOG_KINDS[form.kind]
  const groups = fieldsOf(form)
  const has = (g: FieldGroup) => groups.includes(g)
  const errors: Record<string, string> = {}

  if (config.character === 'required' && !form.character.trim()) errors.character = 'Pick a character.'
  if (has('destination') && !form.destination.trim()) errors.destination = 'Where did the party go?'
  const rows = cleanRows(form.items)
  if (has('items') && !rows.length && !form.gold) errors.items = 'Add at least one item or some gold.'
  if (form.kind === 'loot' && !has('items') && !form.gold) errors.gold = 'How much?'
  if (has('stock') && !rows.length) errors.items = 'Choose an item.'
  if ((has('items') || has('stock')) && rows.some((row) => row.quantity! < 1)) errors.items = 'The quantity is at least 1.'
  if (has('to') && form.toNpc !== null) {
    if (!form.toNpc.trim()) errors.to = 'What is the name of the NPC?'
  } else if (form.action === 'gave' && form.from === form.to) errors.to = 'Choose somebody else to give it to.'
  if (has('purpose') && !form.purpose.trim()) errors.purpose = 'What was the check for?'
  if (has('spell') && !form.spellName.trim()) errors.spell = 'Which spell?'
  if (has('status') && !form.status.trim()) errors.status = 'Which status?'
  if (config.noteRequired && !form.note.trim()) errors.note = 'Write what happened.'

  // The die decides the range: a d20 rolls 1-20, a d6 1-6. (The modifier is separate.)
  const wrong = has('roll') ? rollError(form.roll, dieFaces(form.die)) : null
  if (wrong) errors.roll = wrong
  if (has('damage') || has('healing')) {
    if ((toInt(form.damage.total) ?? 0) < 0) errors.damage = 'That can’t be less than 0.'
    else if (has('healing') && toInt(form.damage.total) === null) errors.damage = 'How many hit points?'
  }
  if (has('group')) {
    const bad = form.group.find((row) => rollError(row.roll, 20))
    if (bad) errors.group = `${bad.name}: ${rollError(bad.roll, 20)}`
    else if (!rolledRows(form).length) errors.group = 'Enter at least one roll, or a ✓ or ✗.'
  }
  if (has('duration') && toInt(form.rounds) !== null && toInt(form.rounds)! < 1) errors.duration = 'At least 1 round.'
  const level = toInt(form.spellLevel)
  if (has('spell') && level !== null && (level < 0 || level > 9)) errors.spell = 'Spell level is 0 (cantrip) to 9.'
  if (has('gold') && form.gold !== null && form.gold < 0) errors.gold = 'Type the amount without a minus; the action decides.'

  return errors
}

// The reverse: fills the form from an existing line, for "Edit". null = not editable here.
export function formFromEvent(event: SessionEvent): QuickLogForm | null {
  const kind = kindOfEvent(event)
  if (!kind) return null

  const config = QUICK_LOG_KINDS[kind]
  const form = emptyForm(kind)
  const d = event.details ?? {}
  const str = (n: number | null | undefined) => (n == null ? '' : String(n))

  form.action = event.log_action
  // "Party" and "Narrator" were written because nobody was picked, so they go back to that.
  form.character = config.character === 'group' || [WHOLE_PARTY, NARRATOR].includes(event.log_characters ?? '') ? '' : (event.log_characters ?? '')
  form.note = event.note ?? ''
  form.destination = d.destination ?? ''
  form.target = d.target ?? ''
  form.weapon = d.weapon ?? ''
  form.damageDice = d.damage_roll?.dice ?? ''
  form.damageType = d.damage_roll?.type ?? ''
  form.damage = rollFrom(d.damage_roll?.result, d.damage_roll?.modifier, d.healing ?? d.damage)
  form.status = d.status ?? ''

  if (d.roll) {
    form.die = d.roll.die && (DICE as readonly string[]).includes(d.roll.die) ? d.roll.die : form.die
    form.roll = rollFrom(d.roll.result, d.roll.modifier, d.roll.total)
    form.dc = str(d.roll.dc)
    form.purpose = d.roll.purpose ?? ''
    form.outcome = d.roll.success == null ? '' : d.critical ? 'crit' : d.roll.success ? 'pass' : 'fail'
  }
  // Older lines: an attack without damage was the way to say it missed.
  if (kind === 'attack' && !form.outcome && d.damage == null) form.outcome = 'fail'
  if (d.spell) {
    form.spellName = d.spell.name
    form.spellLevel = str(d.spell.level)
    form.ritual = !!d.spell.ritual
    form.concentration = !!d.spell.concentration
    form.rounds = str(d.spell.rounds)
    // Older lines: 0 damage was typed for spells that don't do any.
    form.effect = d.spell.effect ?? (d.healing != null ? 'healing' : d.damage ? 'damage' : 'other')
    form.versus = d.save ? 'save' : d.roll ? 'attack' : 'none'
    form.saveAbility = d.save?.ability ?? form.saveAbility
    form.saveDc = str(d.save?.dc)
    form.saved = d.save?.success == null ? '' : d.save.success ? 'pass' : 'fail'
  }
  if (d.group) {
    form.purpose = d.group.purpose
    form.dc = str(d.group.dc)
    form.onSuccess = d.group.on_success ?? ''
    form.onFail = d.group.on_fail ?? ''
    form.group = (d.group_rolls ?? []).map((r) => ({
      name: r.name, roll: rollFrom(r.result, r.modifier, r.total), outcome: r.success == null ? '' : r.success ? 'pass' : 'fail',
    }))
  }
  const items = kind === 'items' ? d.items : d.loot
  if (items?.length) form.items = items.map((i) => ({ item: choiceFrom(i), quantity: str(i.quantity ?? 1) }))
  form.from = d.from_character ?? null
  form.to = d.to_character ?? null
  form.toNpc = d.to_npc ?? null
  if (d.gold_delta) form.gold = Math.round(Math.abs(d.gold_delta) * 100)
  form.goldCoin = d.gold_coin ?? 'gp'
  form.goldCharacter = d.gold_character ?? null

  return form
}

// "Current Entry" preview: the line exactly as it would be saved, shaped like a saved line
// so the same SessionLog component draws both.
// nameOf: the API writes the characters' names into a saved line; the preview asks for them.
export function previewEvent(
  form: QuickLogForm, options: PayloadOptions = {}, nameOf: (id: number) => string | undefined = () => undefined,
): SessionEvent {
  const payload = buildPayload(form, options)
  const d = payload.details
  const name = (id?: number | null) => (id == null ? WHOLE_PARTY : nameOf(id))
  if (d?.loot || d?.items) Object.assign(d, { from_name: name(d.from_character), to_name: d.to_npc ?? name(d.to_character) })
  if (d?.gold_character != null) d.gold_name = name(d.gold_character)
  return {
    id: 'preview',
    session_id: '',
    position: 0,
    log_type: payload.log_type,
    log_action: payload.log_action,
    log_characters: payload.log_characters ?? null,
    note: payload.note ?? null,
    round: payload.round ?? null,
    details: payload.details ?? null,
    logged_at: new Date().toISOString(),
    created_at: null,
  }
}

// Maps Laravel's error keys ("details.roll.result", "details.loot.0.name") to the form's
// fields, so each message shows next to the right input.
const ERROR_PREFIXES: [string, FieldGroup | 'general' | 'character' | 'note' | 'action'][] = [
  ['details.roll.purpose', 'purpose'],
  ['details.roll.success', 'outcome'],
  ['details.roll.dc', 'dc'],
  ['details.roll', 'roll'],
  ['details.group.purpose', 'purpose'],
  ['details.group.dc', 'dc'],
  ['details.group', 'group'],
  ['details.group_rolls', 'group'],
  ['details.spell.rounds', 'duration'],
  ['details.save', 'save'],
  ['details.weapon', 'weapon'],
  ['details.spell', 'spell'],
  ['details.target', 'target'],
  ['details.destination', 'destination'],
  ['details.from_character', 'from'],
  ['details.to_character', 'to'],
  ['details.to_npc', 'to'],
  ['details.damage', 'damage'],
  ['details.damage_roll', 'damage'],
  ['details.healing', 'damage'],
  ['details.status', 'status'],
  ['details.loot', 'items'],
  ['details.items', 'items'],
  ['details.gold_character', 'gold'],
  ['details.gold_coin', 'gold'],
  ['details.gold_delta', 'gold'],
  ['log_characters', 'character'],
  ['note', 'note'],
  ['log_action', 'action'],
  ['log_type', 'action'],
]

export function groupErrors(fields: Record<string, string[]>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, messages] of Object.entries(fields)) {
    const match = ERROR_PREFIXES.find(([prefix]) => key === prefix || key.startsWith(`${prefix}.`))
    const group = match?.[1] ?? 'general'
    if (!out[group] && messages[0]) out[group] = messages[0]
  }
  return out
}

// ---------------------------------------------------------------------------------------
// How a saved line looks in the log (badge label, colour, icon)
// ---------------------------------------------------------------------------------------

export interface EventLook {
  label: string
  color: ArcaneColor
  icon: IconDefinition
}

const COMBAT_LINES: Record<string, string> = {
  [COMBAT_START]: 'Rolled initiative',
  [NEXT_ROUND]: 'Next round',
  [COMBAT_END]: 'Finished combat',
  [EFFECT_END]: 'Effect ended',
}

// The colour a line's badge and timeline marker use. Pearl is a glow colour for the dark
// toolbar; on parchment it needs something darker.
export function badgeColor(color: ArcaneColor): string {
  return color === 'pearl' ? 'almond' : color
}

// An attack that missed (shown with a "Missed" badge). A spell only when somebody said so: most
// spells without damage did exactly what they should. Attacks from before there was a ✓ and ✗
// have no damage when they missed.
export function isMiss(event: Pick<SessionEvent, 'log_action' | 'details'>): boolean {
  const { log_action: action, details: d } = event
  if (action !== 'attack' && action !== 'cast_spell') return false
  return d?.roll?.success === false || (action === 'attack' && d?.roll?.success == null && d?.damage == null)
}

// Short / Long Rest: one click on the toolbar writes one of these (log_type 'rest', no form).
// For now they are plain lines; rest details (hit dice, spell slots…) can come later.
export const REST_ACTIONS = {
  short_rest: { label: 'Short Rest', color: 'green', icon: faMugHot },
  long_rest: { label: 'Long Rest', color: 'lime', icon: faCampground },
} as const satisfies Record<string, EventLook>

export type RestAction = keyof typeof REST_ACTIONS

// Milestone lines that get a lightly tinted background in the log, so rests and the start of
// a fight stand out when scrolling, without drowning the text (see SessionLog.vue).
// The end of a fight is darker still: see isCombatEnd.
const TINTED_ACTIONS: string[] = ['short_rest', 'long_rest', COMBAT_START, NEXT_ROUND]

export function isTinted(event: Pick<SessionEvent, 'log_action'>): boolean {
  return TINTED_ACTIONS.includes(event.log_action)
}

// Finished combat closes a whole chapter of the log, so it gets a dark red background.
export const isCombatEnd = (event: Pick<SessionEvent, 'log_action'>) => event.log_action === COMBAT_END

export function restPayload(action: RestAction): SessionEventPayload {
  return { log_type: 'rest', log_action: action, log_characters: WHOLE_PARTY }
}

export function eventLook(event: Pick<SessionEvent, 'log_action'> & Partial<Pick<SessionEvent, 'details'>>): EventLook {
  const rest = REST_ACTIONS[event.log_action as RestAction]
  if (rest) return rest

  const kind = kindOfEvent(event)
  if (kind) {
    const config = QUICK_LOG_KINDS[kind]
    const onlyMoney = kind === 'loot' && !!event.details?.gold_delta && !event.details.loot?.length
    return { label: actionOption(kind, event.log_action)?.label ?? config.label, color: config.color, icon: onlyMoney ? faCoins : config.icon }
  }
  const combatLabel = COMBAT_LINES[event.log_action]
  if (combatLabel) return { label: combatLabel, color: 'red', icon: { [COMBAT_END]: faFlagCheckered, [NEXT_ROUND]: faHourglassEnd, [EFFECT_END]: faHourglassEnd }[event.log_action] ?? faCrosshairs }

  // Anything else (e.g. "campaign_started"): readable text, neutral look.
  const text = event.log_action.replace(/_/g, ' ')
  return { label: text.charAt(0).toUpperCase() + text.slice(1), color: 'pearl', icon: faPencil }
}
