import { ABILITIES } from '@/lib/abilities'
import type { ClassCasting, Spell, SpellSchool, SpellSlots, Spellcasting } from '@/types/spells'

// How spells look and read, and what a character can do with one.

export const SCHOOL_ICONS: Record<SpellSchool, string> = {
  Abjuration: 'bolt-shield', Conjuration: 'player-teleport', Divination: 'crystal-ball', Enchantment: 'crowned-heart',
  Evocation: 'fire-symbol', Illusion: 'arcane-mask', Necromancy: 'skull', Transmutation: 'cycle',
}
export const SCHOOLS = Object.keys(SCHOOL_ICONS) as SpellSchool[]

// The class that colours a spell (main.css, .spell-*).
export const spellClass = (spell: Pick<Spell, 'school'>) => `spell-${spell.school.toLowerCase()}`

const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`
export const levelLabel = (level: number) => (level ? `${ordinal(level)} level` : 'Cantrips')
// "3rd-level Evocation", "Evocation cantrip"
export const spellKind = (s: Pick<Spell, 'level' | 'school'>) => (s.level ? `${ordinal(s.level)}-level ${s.school}` : `${s.school} cantrip`)

// The rulesets write it differently: "1 action" and "Action". The part after the comma ("which you
// take when...") is only on the card.
export function castingTime(spell: Pick<Spell, 'casting_time'>, short = false): string {
  const text = spell.casting_time.replace(/^1 (action|bonus action|reaction)/i, '$1')
  const capital = text.charAt(0).toUpperCase() + text.slice(1)
  return short ? capital.split(',')[0]!.replace(/bonus action/i, 'Bonus action') : capital
}

export const TIMES = { action: 'Action', bonus: 'Bonus action', reaction: 'Reaction', longer: 'Longer' } as const
export type CastingKind = keyof typeof TIMES
export function castingKind(spell: Pick<Spell, 'casting_time'>): CastingKind {
  const text = castingTime(spell).toLowerCase()
  return text.startsWith('bonus') ? 'bonus' : text.startsWith('reaction') ? 'reaction' : text.startsWith('action') ? 'action' : 'longer'
}

export function durationText(spell: Pick<Spell, 'duration' | 'concentration'>): string {
  const text = spell.duration.replace(/^concentration,\s*/i, '')
  return spell.concentration ? `Concentration, ${text.toLowerCase()}` : text.charAt(0).toUpperCase() + text.slice(1)
}

const COMPONENTS: Record<string, string> = { V: 'Verbal', S: 'Somatic', M: 'Material' }
export const componentsText = (spell: Pick<Spell, 'components'>) =>
  spell.components.split(/,\s*/).map((c) => COMPONENTS[c] ?? c).join(', ')

// ---- Damage -----------------------------------------------------------------------------------

// Who casts it: the dice of a cantrip grow with the character, of the others with the slot.
export interface Caster { characterLevel: number; modifier: number; maxSlot: number }

// The highest slot this class's spells can be cast with. Slots are shared, so a multiclass
// character can have higher ones than the class alone brings.
export const highestSlot = (casting: Spellcasting) => Math.max(0, ...casting.slots.map((s) => s.level), casting.pact_slots?.level ?? 0)

// The slots worth choosing between: none when the dice stay the same.
export function slotChoices(spell: Pick<Spell, 'level' | 'damage'>, caster: Caster): number[] {
  if (!spell.level || !spell.damage.some((d) => Object.keys(d.dice).length > 1)) return []
  const top = Math.max(spell.level, caster.maxSlot)
  return Array.from({ length: top - spell.level + 1 }, (_, i) => spell.level + i)
}

function withModifier(dice: string, modifier: number): string {
  if (dice === 'MOD') return String(modifier)
  const sign = modifier < 0 ? `− ${-modifier}` : `+ ${modifier}`
  return dice.replace(/\+ MOD/, sign).replace(/ [+−] 0$/, '')
}

// The dice of a spell, per type of damage. `slot` is ignored for a cantrip.
export function damageParts(spell: Pick<Spell, 'level' | 'damage'>, caster: Caster, slot = spell.level): { dice: string; type: string }[] {
  const level = spell.level ? slot : caster.characterLevel
  return spell.damage.flatMap(({ type, dice }) => {
    // The table only has the levels where it changes: take the last one reached.
    const key = Object.keys(dice).map(Number).filter((l) => l <= level).sort((a, b) => b - a)[0]
    return key === undefined ? [] : [{ dice: withModifier(dice[key]!, caster.modifier), type }]
  })
}

// "8d6 fire", "2d8 + 4 healing"
export const damageText = (spell: Pick<Spell, 'level' | 'damage'>, caster: Caster, slot = spell.level): string =>
  damageParts(spell, caster, slot).map((p) => `${p.dice} ${p.type}`).join(' + ')

const abilityLabel = (key: string) => ABILITIES.find((a) => a.key === key)?.label ?? key

// What the target or the caster rolls: "Dexterity save, DC 15 (half on success)".
export function rollText(spell: Pick<Spell, 'save_ability' | 'save_success' | 'attack_type'>, casting: Pick<ClassCasting, 'save_dc' | 'attack_bonus'>) {
  const { attack_bonus: attack } = casting
  return {
    attack: spell.attack_type && `${spell.attack_type === 'melee' ? 'Melee' : 'Ranged'} spell attack ${attack < 0 ? `−${-attack}` : `+${attack}`}`,
    save: spell.save_ability && `${abilityLabel(spell.save_ability)}, DC ${casting.save_dc}${spell.save_success === 'half' ? ' (half on success)' : ''}`,
  }
}

// ---- The tabs ---------------------------------------------------------------------------------

export type SpellTab = 'known' | 'prepared' | 'gained' | 'learn'

// What each class calls the spells its subclass brings.
const GAINED_NAMES: Record<string, string> = {
  cleric: 'Domain Spells', druid: 'Circle Spells', paladin: 'Oath Spells', warlock: 'Patron Spells', sorcerer: 'Origin Spells',
  artificer: 'Specialist Spells', bard: 'College Spells', ranger: 'Conclave Spells', wizard: 'School Spells',
}

// Known casters learn a few spells; a wizard writes them in a book and prepares some; the others
// know their whole class list and prepare from that.
export function spellTabs(casting: ClassCasting): { key: SpellTab; label: string; icon: string }[] {
  const gained = { key: 'gained', label: GAINED_NAMES[casting.class.slug] ?? 'Subclass Spells', icon: 'aura' } as const
  const prepared = { key: 'prepared', label: 'Prepared', icon: 'burning-book' } as const
  const learn = { key: 'learn', label: 'Learn Spells', icon: 'quill-ink' } as const
  if (casting.mode === 'known') return [{ key: 'known', label: 'Spells Known', icon: 'book' }, gained, learn]
  if (casting.mode === 'spellbook') return [{ key: 'known', label: 'Spellbook', icon: 'book' }, prepared, gained, learn]
  return [{ key: 'known', label: `${casting.class.name} Spells`, icon: 'book' }, prepared, gained]
}

export function spellsOf(casting: ClassCasting, tab: SpellTab, spells: Map<number, Spell>): Spell[] {
  const gained = casting.gained.map((g) => g.spell_id)
  const picks = casting.picks.map((p) => p.spell_id)
  const ready = casting.picks.filter((p) => p.is_prepared).map((p) => p.spell_id)
  const ids = {
    // What a class gives is always ready, so it's also with the spells that can be cast now.
    known: casting.mode === 'known' ? [...gained, ...picks] : casting.mode === 'spellbook' ? picks : [...gained, ...picks, ...casting.options],
    prepared: [...gained, ...ready],
    gained: [...gained, ...casting.expanded],
    learn: [...casting.options, ...picks],
  }[tab]
  return [...new Set(ids)].map((id) => spells.get(id)).filter((s): s is Spell => !!s)
}

export type SpellStatus = 'always' | 'prepared' | 'known' | 'book' | null
export function statusOf(casting: ClassCasting, spell: Pick<Spell, 'id' | 'level'>): SpellStatus {
  if (casting.gained.some((g) => g.spell_id === spell.id)) return 'always'
  const pick = casting.picks.find((p) => p.spell_id === spell.id)
  if (!pick) return null
  if (casting.mode === 'known' || !spell.level) return 'known'
  return pick.is_prepared ? 'prepared' : 'book'
}
export const STATUS_LABELS = { always: 'Always prepared', prepared: 'Prepared', known: 'Known', book: 'In spellbook' } as const

// What the player can do with a spell. pick: null = take it off the list, otherwise is_prepared.
export interface SpellAction { key: string; label: string; done: string; pick: boolean | null }
export function spellActions(casting: ClassCasting, spell: Pick<Spell, 'id' | 'level'>): SpellAction[] {
  const status = statusOf(casting, spell)
  const drop = (label: string, done: string): SpellAction => ({ key: 'drop', label, done, pick: null })
  switch (status) {
    case 'always': return []
    case 'known': return [drop('Forget', 'Forgotten')]
    case 'book': return [{ key: 'prepare', label: 'Prepare', done: 'Prepared', pick: true }, drop('Remove from spellbook', 'Removed from the spellbook')]
    case 'prepared': return casting.mode === 'spellbook'
      ? [{ key: 'unprepare', label: 'Unprepare', done: 'No longer prepared', pick: false }, drop('Remove from spellbook', 'Removed from the spellbook')]
      : [drop('Unprepare', 'No longer prepared')]
  }
  if (!casting.options.includes(spell.id)) return []
  if (casting.mode === 'known' || !spell.level) return [{ key: 'learn', label: 'Learn', done: 'Learned', pick: true }]
  return casting.mode === 'spellbook'
    ? [{ key: 'write', label: 'Write in spellbook', done: 'Written in the spellbook', pick: false }]
    : [{ key: 'prepare', label: 'Prepare', done: 'Prepared', pick: true }]
}

// ---- Search and filters -----------------------------------------------------------------------

export interface SpellFilters {
  search: string
  level: number | null
  school: SpellSchool | ''
  time: CastingKind | ''
  special: '' | 'concentration' | 'no-concentration' | 'ritual' | 'damage' | 'healing' | 'save' | 'attack'
}
export const emptySpellFilters = (): SpellFilters => ({ search: '', level: null, school: '', time: '', special: '' })

const isHealing = (s: Spell) => s.damage.some((d) => d.type === 'healing')
const SPECIAL: Record<SpellFilters['special'], (s: Spell) => boolean> = {
  '': () => true, concentration: (s) => s.concentration, 'no-concentration': (s) => !s.concentration, ritual: (s) => s.ritual,
  damage: (s) => s.damage.some((d) => !/healing|hp|hit points/.test(d.type)), healing: isHealing, save: (s) => !!s.save_ability, attack: (s) => !!s.attack_type,
}

export function filterSpells(spells: Spell[], f: SpellFilters): Spell[] {
  // Every word must be somewhere: "fire dexterity".
  const words = f.search.toLowerCase().split(/\s+/).filter(Boolean)
  return spells
    .filter((s) => f.level === null || s.level === f.level)
    .filter((s) => !f.school || s.school === f.school)
    .filter((s) => !f.time || castingKind(s) === f.time)
    .filter(SPECIAL[f.special])
    .filter((s) => {
      const text = [s.name, s.school, s.description, ...s.damage.map((d) => d.type)].join(' ').toLowerCase()
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
}

export function byLevel(spells: Spell[]): { level: number; spells: Spell[] }[] {
  return [...new Set(spells.map((s) => s.level))].sort((a, b) => a - b).map((level) => ({ level, spells: spells.filter((s) => s.level === level) }))
}

// The slots of one level: the shared ones, and the Warlock's own (pact) when they are of that level.
export type LevelSlots = SpellSlots & { pact: boolean }
export const allSlots = (casting: Spellcasting): LevelSlots[] => [
  ...casting.slots.map((s) => ({ ...s, pact: false })),
  ...(casting.pact_slots ? [{ ...casting.pact_slots, pact: true }] : []),
]
