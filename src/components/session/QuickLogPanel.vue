<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { faFeatherPointed, faUsers, faXmark } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import NumberInput from '@/components/common/NumberInput.vue'
import SessionLog from '@/components/session/SessionLog.vue'
import CharacterRow from './CharacterRow.vue'
import GroupRollFields from './GroupRollFields.vue'
import OutcomeButtons from './OutcomeButtons.vue'
import RollInput from './RollInput.vue'
import SpellFields from './SpellFields.vue'
import TargetInput from './TargetInput.vue'
import WorthInput from './WorthInput.vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { useInventoryStore } from '@/stores/inventory'
import { useGameSessionStore } from '@/stores/gameSession'
import { isUsable } from '@/lib/items'
import { parseApiError } from '@/lib/error'
import { useFighters, type Fighter } from '@/composables/useFighters'
import { useSheets } from '@/composables/useSheets'
import { attackOutcome, concentrationDc, loggedAttacks, outcomeAgainst, purposeModifier, weaponAttacks, type WeaponAttack } from '@/lib/checks'
import { activeEffects } from '@/lib/combat'
import { formatMoney } from '@/lib/money'
import { doubleDice, emptyRoll, setRoll, type RollFields } from '@/lib/rolls'
import {
  QUICK_LOG_KINDS,
  actionOption,
  buildPayload,
  emptyForm,
  fieldsOf,
  formFromEvent,
  groupErrors,
  previewEvent,
  tabOf,
  toInt,
  validateForm,
  type FieldGroup,
  type ItemRow,
  type QuickLogForm,
  type QuickLogKind,
  PURPOSE_OPTIONS,
} from '@/lib/quickLog'
import type { ItemChoice } from '@/types/inventory'
import { dieFaces, type SessionEvent } from '@/types/session'
import { useToastStore } from '@/stores/toast'

// The fields of ONE quick log (Travel, Loot, Skill Check, Notes, or a combat one), a
// "Current Entry" preview, and "+ Add Entry". Which fields show is decided by lib/quickLog.ts.
// Pass `editing` to edit a saved line with the same form.
const props = defineProps<{
  kind: QuickLogKind
  combat: boolean // every line becomes log_type 'combat'
  round: number | null // current combat round (null outside combat)
  editing: SessionEvent | null
}>()
const emit = defineEmits<{ saved: [event: SessionEvent]; cancelEdit: []; switch: [kind: QuickLogKind] }>()
// Who is picked in the character row; '' = the party. It lives in the toolbar, so it stays the same
// from one quick log to the next. A line being edited has its own.
const selected = defineModel<string>('character', { default: '' })

const store = useGameSessionStore()
const { fighters } = useFighters()
const { sheet: sheetOf, spells: spellsOf } = useSheets()

const form = ref<QuickLogForm>(emptyForm(props.kind))
const inventory = useInventoryStore()
const errors = ref<Record<string, string>>({})
const message = ref('')
const saving = ref(false)
const fieldsEl = ref<HTMLElement | null>(null)

// A new kind (button clicked) or a line opened for edit -> fresh form.
watch(
  () => [props.kind, props.editing] as const,
  ([, editing], [, edited]) => {
    const saved = editing && formFromEvent(editing)
    const { kind: from, purpose, dc } = form.value
    if (saved) form.value = saved
    else startForm()
    // From one roller to the whole group, or back: it's still about the same thing.
    if (!editing && !edited && from !== props.kind && tabOf(from) === tabOf(props.kind)) Object.assign(form.value, { purpose, dc })
    errors.value = {}
    message.value = ''
  },
)

// ---- Who ------------------------------------------------------------------------------------

// Only the party has an inventory or loots something; a monster can attack, cast and roll.
const people = computed<Fighter[]>(() => {
  const list = fighters.value.filter((f) => !f.isEnemy || QUICK_LOG_KINDS[form.value.kind].enemies)
  // A line being edited may be about somebody who isn't in the party any more, or a monster from
  // an earlier fight: they stay a choice, so editing doesn't blank them.
  const name = form.value.character
  return !name || list.some((f) => f.name === name) || !props.editing ? list
    : [...list, { name, characterId: null, avatarUrl: null, isEnemy: false, absent: false, initiative: null }]
})
const character = computed({
  get: () => form.value.character,
  set: (name) => {
    form.value.character = name
    if (!props.editing) selected.value = name
    characterPicked()
  },
})
const sheet = computed(() => sheetOf(people.value.find((f) => f.name === form.value.character)?.characterId))
const spells = computed(() => (form.value.kind === 'cast_spell' ? spellsOf(people.value.find((f) => f.name === form.value.character)?.characterId) : null))

// An empty form for the character who is still picked.
function startForm(action?: string) {
  form.value = { ...emptyForm(props.kind), ...(action && { action }) }
  filled = ''
  autoOutcome = ''
  if (people.value.some((f) => f.name === selected.value)) form.value.character = selected.value
  characterPicked()
}
// The fight is over (or a goblin was taken out of it): it can't stay picked.
watch(fighters, (list) => {
  if (selected.value && !list.some((f) => f.name === selected.value)) character.value = ''
})

const config = computed(() => QUICK_LOG_KINDS[form.value.kind])
const groups = computed(() => fieldsOf(form.value))
const has = (group: FieldGroup) => groups.value.includes(group)
const goldLabel = computed(() =>
  actionOption(form.value.kind, form.value.action)?.gold === 'spent' ? 'Gold spent' : 'Gold gained',
)

// When editing, the line keeps its own type and round.
const payloadOptions = computed(() => ({
  combat: props.editing ? props.editing.log_type === 'combat' : props.combat,
  round: props.editing ? props.editing.round : props.round,
}))
const preview = computed(() => previewEvent(form.value, payloadOptions.value, (id) => inventory.characters.find((c) => c.id === id)?.name))

// ---- Items ----------------------------------------------------------------------------------
onMounted(() => inventory.load())

// Each row keeps its own item picker, also when a row above it is removed.
const rowKeys = new WeakMap<object, number>()
let nextKey = 0
function keyOf(row: ItemRow): number {
  if (!rowKeys.has(row)) rowKeys.set(row, nextKey++)
  return rowKeys.get(row)!
}

// "Elowen used…" is nearly always about something Elowen has.
// And who loots something has it.
function characterPicked() {
  const id = inventory.characters.find((c) => c.name === form.value.character)?.id ?? null
  if (form.value.kind === 'loot') form.value.to = id
  // Everybody has their own weapons and spells. In a saved line only the name was wrong.
  if (!props.editing && form.value.kind === 'attack') pickWeapon(null)
  if (!props.editing && form.value.kind === 'cast_spell') spellFields.value?.clear()
  if (form.value.kind !== 'items') return
  form.value.from = id
  ownerChanged()
}
function ownerChanged() {
  form.value.items = [{ item: null, quantity: '1' }]
}

// What the chosen owner has; for Used only what can be used up, so nobody drinks their sword. The same potion on the belt and in the pouch is one choice. When a
// line is edited its own items are no longer in the inventory, so they're added.
interface Stock { item: ItemChoice; quantity: number }
const same = (a: ItemChoice, b: ItemChoice) =>
  a.item_id === b.item_id && a.magic_type_id === b.magic_type_id && a.bonus === b.bonus && a.value_cp === b.value_cp
const stock = computed<Stock[]>(() => {
  const list: Stock[] = []
  for (const i of inventory.items.filter((o) => o.character_id === form.value.from && (form.value.action !== 'used' || isUsable(o)))) {
    const item: ItemChoice = {
      name: i.name, item_id: i.item_id, magic_type_id: i.magic_type_id, bonus: i.bonus, value_cp: i.own_value_cp,
      is_magical: i.is_magical, requires_attunement: i.requires_attunement,
    }
    const known = list.find((s) => same(s.item, item))
    if (known) known.quantity += i.quantity
    else list.push({ item, quantity: i.quantity })
  }
  for (const { item } of form.value.items) {
    if (item && !list.some((s) => same(s.item, item))) list.push({ item, quantity: 0 })
  }
  return list.sort((a, b) => a.item.name.localeCompare(b.item.name))
})
const stockOptions = computed<SearchOption[]>(() =>
  stock.value.map((s, i) => ({ value: i, label: s.item.name, hint: s.quantity ? `× ${s.quantity}` : 'In this entry' })))
const stockIndex = (row: ItemRow) => {
  const i = stock.value.findIndex((s) => row.item && same(s.item, row.item))
  return i < 0 ? null : i
}
function pickStock(row: ItemRow, index: number | null) {
  row.item = index === null ? null : (stock.value[index]?.item ?? null)
}

function addItem() {
  form.value.items.push({ item: null, quantity: '1' })
}
function removeItem(index: number) {
  form.value.items.splice(index, 1)
  if (form.value.items.length === 0) addItem()
}

const toast = useToastStore()

async function submit() {
  if (saving.value) return
  message.value = ''
  errors.value = validateForm(form.value)
  if (Object.keys(errors.value).length) return

  saving.value = true
  try {
    const payload = buildPayload(form.value, payloadOptions.value)
    const saved = props.editing ? await store.editEvent(props.editing.id, payload) : await store.addEvent(payload)
    emit('saved', saved)
    // Adding is the fast path (the new line appears in the log right away), so only edits
    // get a toast; a toast per quick log would bury the screen mid-combat.
    if (props.editing) toast.success('Entry updated', `#${saved.position} was saved.`)

    if (!props.editing) {
      // Quick reset for the next entry: same kind and action, everything else cleared.
      const action = form.value.action
      const { weapon, target } = form.value
      startForm(action)
      // A second attack is usually with the same weapon at the same target.
      if (props.kind === 'attack') {
        pickWeapon(weapon)
        form.value.target = target
      }
      await nextTick()
      focus()
    }
  } catch (err) {
    const parsed = parseApiError(err)
    message.value = parsed.message
    errors.value = groupErrors(parsed.fields)
    toast.error(props.editing ? 'Could not update the entry' : 'Could not add the entry', parsed.message)
  } finally {
    saving.value = false
  }
}

// Lets the toolbar jump straight into the first field after a kind button is clicked.
function focus() {
  fieldsEl.value?.querySelector<HTMLElement>('select, input')?.focus()
}
defineExpose({ focus })

// Purpose / Skill: SearchSelect works with numeric values, the form keeps the text, so the
// list is indexed and this computed translates both ways. A saved line whose purpose isn't in
// the list (typed before this was a dropdown) gets it added at the end, so editing shows it.
const purposeOptions = computed<SearchOption[]>(() => {
  const current = form.value.purpose.trim()
  const extra = current && !PURPOSE_OPTIONS.some((o) => o.label === current) ? [{ label: current, hint: 'Saved' }] : []
  return [...PURPOSE_OPTIONS, ...extra].map((o, i) => ({ value: i, ...o }))
})
const purposeIndex = computed<number | null>({
  get: () => purposeOptions.value.find((o) => o.label === form.value.purpose.trim())?.value ?? null,
  set: (i) => {
    form.value.purpose = i === null ? '' : (purposeOptions.value[i]?.label ?? '')
  },
})

// ---- Rolls ----------------------------------------------------------------------------------

// The modifier comes from the character sheet, unless somebody typed another one.
let filled = ''
watch(() => [sheet.value, form.value.purpose, form.value.kind] as const, ([c, purpose, kind]) => {
  if (props.editing || kind !== 'skill_check') return
  // A death save adds nothing and always needs a 10 (PHB, "Death Saving Throws").
  if (purpose === 'Death save' && !form.value.dc) form.value.dc = '10'
  if (form.value.roll.modifier !== '' && form.value.roll.modifier !== filled) return
  const modifier = c && purpose ? purposeModifier(c, purpose) : null
  filled = modifier === null ? '' : String(modifier)
  form.value.roll = setRoll(form.value.roll, 'modifier', filled)
  decide()
})

// ✓ or ✗ by itself where the rules leave no doubt: a check against a DC, a natural 20 or 1 on an
// attack. A click still wins, until the roll changes.
let autoOutcome: QuickLogForm['outcome'] = ''
function decide() {
  const next = has('dc') ? outcomeAgainst(form.value.roll, form.value.dc) : attackOutcome(form.value.roll)
  if (next || form.value.outcome === autoOutcome) setOutcome(next)
  autoOutcome = next
}
function roll(value: RollFields) {
  form.value.roll = value
  decide()
}

// A critical hit rolls the damage dice twice.
let normalDice = ''
function setOutcome(next: QuickLogForm['outcome']) {
  const before = form.value.outcome
  if (next === before) return
  form.value.outcome = next
  if (next === 'crit') {
    normalDice = form.value.damageDice
    form.value.damageDice = doubleDice(normalDice)
  } else if (before === 'crit' && form.value.damageDice === doubleDice(normalDice)) form.value.damageDice = normalDice
}

// Weapons: the character's own with everything filled in, or what this monster used before. Any
// other name can be typed.
const attacks = computed<WeaponAttack[]>(() =>
  sheet.value ? weaponAttacks(sheet.value) : form.value.character ? loggedAttacks(store.events, form.value.character) : [])
const signed = (n: number | null) => (n === null ? '' : n < 0 ? `−${-n}` : `+${n}`)
const weaponOptions = computed<SearchOption[]>(() => {
  const typed = form.value.weapon && !attacks.value.some((a) => a.name === form.value.weapon) ? [{ name: form.value.weapon, hint: '' }] : []
  return [...attacks.value.map((a) => ({ name: a.name, hint: [signed(a.attack), a.dice && `${a.dice}${a.modifier ? signed(a.modifier) : ''}`].filter(Boolean).join(' · ') })), ...typed]
    .map((o, i) => ({ value: i, label: o.name, hint: o.hint }))
})
const weaponIndex = computed(() => weaponOptions.value.find((o) => o.label === form.value.weapon)?.value ?? null)
function pickWeapon(name: string | null) {
  form.value.weapon = name ?? ''
  if (props.editing) return // the numbers of a saved line are what was rolled then
  const attack = attacks.value.find((a) => a.name === name)
  const text = (n: number | null | undefined) => (n == null ? '' : String(n))
  form.value.roll = setRoll(form.value.roll, 'modifier', text(attack?.attack))
  normalDice = attack?.dice ?? ''
  form.value.damageDice = form.value.outcome === 'crit' ? doubleDice(normalDice) : normalDice
  form.value.damageType = attack?.type ?? ''
  form.value.damage = setRoll(emptyRoll(), 'modifier', text(attack?.modifier))
  if (/^\d+$/.test(normalDice)) form.value.damage = setRoll(form.value.damage, 'result', normalDice) // a fist does 1, no dice
}

// ---- Targets --------------------------------------------------------------------------------
const spellFields = ref<InstanceType<typeof SpellFields> | null>(null)
// The other side first: enemies for an attack, friends for a buff or a cure.
const targets = computed(() => {
  const helps = form.value.kind === 'cast_spell' && (form.value.effect === 'buff' || form.value.effect === 'healing')
  const isEnemy = !!fighters.value.find((f) => f.name === form.value.character)?.isEnemy
  return fighters.value.filter((f) => !f.absent && (helps || f.name !== form.value.character) && (props.combat ? f.initiative !== null : !f.isEnemy))
    .sort((a, b) => Number((a.isEnemy === isEnemy) !== helps) - Number((b.isEnemy === isEnemy) !== helps)).map((f) => ({ name: f.name, hint: f.isEnemy ? 'Enemy' : 'Party' }))
})

// Damage can break concentration, and that's easy to forget (PHB, "Concentration").
const shaken = computed(() => {
  const damage = toInt(form.value.damage.total)
  if (!props.combat || !damage || !has('damage')) return []
  const hurt = form.value.kind === 'status' ? [form.value.character] : form.value.target.split(',').map((t) => t.trim())
  return activeEffects(store.events).filter((e) => e.concentration && e.caster && hurt.includes(e.caster))
    .map((e) => `${e.caster} is concentrating on ${e.name}: Constitution save, DC ${concentrationDc(damage)}.`)
})

// ---- Money and NPCs -------------------------------------------------------------------------
const goldAfter = computed(() => {
  if (!form.value.gold || form.value.goldCharacter !== null || props.editing) return null
  const now = Math.round(store.partyGold * 100)
  const next = now + (actionOption(form.value.kind, form.value.action)?.gold === 'spent' ? -1 : 1) * form.value.gold
  return { now, next }
})

// "To" is a character, the party, or somebody outside of it.
const recipient = computed({
  get: () => (form.value.toNpc !== null ? 'npc' : form.value.to),
  set: (to: number | 'npc' | null) => {
    form.value.toNpc = to === 'npc' ? '' : null
    form.value.to = to === 'npc' ? null : to
  },
})
const npcNames = computed(() => [...new Set([
  ...(store.session?.npcs ?? []).map((n) => n.name), ...store.events.flatMap((e) => e.details?.to_npc ?? []),
])].sort((a, b) => a.localeCompare(b)))

const DAMAGE_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder']

const inputClass = 'w-full rounded border bg-parchment/90 p-1.5 text-sm text-ink'
const labelClass = 'mb-1 block text-xs font-bold tracking-wide text-cream uppercase'
const border = (key: string) => (errors.value[key] ? 'border-red' : 'border-gold')
</script>

<template>
  <!-- grid-cols-1: never wider than a phone, whatever the rolls and names inside ask for. -->
  <form class="grid grid-cols-1 gap-x-6 gap-y-3 lg:grid-cols-[3fr_2fr]" novalidate @submit.prevent="submit" @keydown.esc="editing && emit('cancelEdit')">
    <!-- Who: always at the same place, whatever is being logged. Not for a group, where everybody
         rolls. A group roll is a skill check for everybody, so that's where its button is; clicking
         it again goes back to one character. -->
    <div class="lg:col-span-2">
      <div class="flex items-start gap-3 max-md:flex-col max-md:gap-2">
      <button
        v-if="tabOf(form.kind) === 'skill_check' && !editing" type="button" :aria-pressed="form.kind === 'group_roll'"
        class="flex min-h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded border px-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-gold"
        :class="form.kind === 'group_roll' ? 'border-shine bg-gold text-ink' : 'border-gold bg-leather text-shine hover:border-shine'"
        @click="emit('switch', form.kind === 'group_roll' ? 'skill_check' : 'group_roll')"
      ><FontAwesomeIcon :icon="faUsers" /> Group Roll</button>
      <CharacterRow
        v-if="config.character !== 'group'" class="min-w-0"
        v-model="character" :people="people" :party="config.character === 'party'" :narrator="config.character === 'narrator'" :invalid="!!errors.character"
        :label="config.character === 'narrator' ? 'Told by' : (actionOption(form.kind, form.action)?.by)"
      />
      </div>
      <p v-if="errors.character" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.character }}</p>
    </div>

    <!-- Fields -->
    <div ref="fieldsEl" class="flex flex-wrap content-start gap-x-4 gap-y-3">
      <!-- Action: only kinds with several actions (Travel, Loot) -->
      <div v-if="config.actions" class="min-w-0 grow basis-44">
        <label for="ql-action" :class="labelClass">Action</label>
        <select id="ql-action" v-model="form.action" :class="[inputClass, border('action')]">
          <option v-for="option in config.actions.filter((a) => !a.old || a.value === form.action)" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="errors.action" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.action }}</p>
      </div>

      <!-- Whose money it is, right of the action -->
      <div v-if="has('gold')" class="min-w-0 grow basis-44">
        <label for="ql-purse" :class="labelClass">Purse</label>
        <select id="ql-purse" v-model="form.goldCharacter" :class="[inputClass, 'border-gold']">
          <option :value="null">Party gold</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>

      <div v-if="has('destination')" class="min-w-0 grow basis-60">
        <label for="ql-destination" :class="labelClass">Destination</label>
        <input id="ql-destination" v-model="form.destination" type="text" maxlength="150" placeholder="Where did the party go?" :class="[inputClass, border('destination')]" />
        <p v-if="errors.destination" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.destination }}</p>
      </div>

      <div v-if="has('purpose')" class="min-w-0 grow basis-44">
        <label for="ql-purpose" :class="labelClass">Purpose / Skill</label>
        <!-- Searchable: type "perc" + Enter for Perception. Only listed choices can be picked. -->
        <SearchSelect
          id="ql-purpose"
          v-model="purposeIndex"
          :options="purposeOptions"
          placeholder="Search skills, checks, saves…"
          :invalid="!!errors.purpose"
          :input-class="`${inputClass} border-gold pe-6`"
        />
        <p v-if="errors.purpose" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.purpose }}</p>
      </div>

      <div v-if="has('dc') && has('group')" class="min-w-0 grow basis-44">
        <label for="ql-dc" :class="labelClass">DC (optional)</label>
        <NumberInput id="ql-dc" v-model="form.dc" placeholder="✓ and ✗ by itself" :class="[inputClass, border('dc')]" />
        <p v-if="errors.dc" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.dc }}</p>
      </div>

      <SpellFields v-if="has('spell')" ref="spellFields" v-model="form" :spells="spells" :combat="payloadOptions.combat" :errors="errors" :targets="targets" :input-class="inputClass" :label-class="labelClass" />

      <div v-if="has('weapon')" class="min-w-0 grow basis-44">
        <label for="ql-weapon" :class="labelClass">Weapon</label>
        <SearchSelect
          id="ql-weapon" :model-value="weaponIndex" :options="weaponOptions" creatable create-hint="Not on the sheet" placeholder="Search or type a weapon" empty-text="Type what they attack with"
          :invalid="!!errors.weapon" :input-class="`${inputClass} border-gold pe-6`" @update:model-value="pickWeapon($event === null ? null : (weaponOptions[$event]?.label ?? null))" @create="pickWeapon"
        />
        <p v-if="errors.weapon" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.weapon }}</p>
      </div>

      <div v-if="has('target') && !has('spell')" class="min-w-0 grow basis-44">
        <label for="ql-target" :class="labelClass">Target</label>
        <TargetInput id="ql-target" v-model="form.target" :people="targets" :invalid="!!errors.target" :input-class="`${inputClass} border-gold pe-6`" />
        <p v-if="errors.target" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.target }}</p>
      </div>

      <div v-if="has('status')" class="min-w-0 grow basis-44">
        <label for="ql-status" :class="labelClass">Status</label>
        <input id="ql-status" v-model="form.status" type="text" maxlength="100" placeholder="Poisoned, prone…" :class="[inputClass, border('status')]" />
        <p v-if="errors.status" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.status }}</p>
      </div>

      <!-- The roll and whether it worked, in one row -->
      <div v-if="has('roll')" class="min-w-0 grow basis-80">
        <label for="ql-roll" :class="labelClass">{{ has('weapon') || has('spell') ? 'To hit' : 'Dice roll' }}</label>
        <RollInput v-if="has('dc')" id="ql-roll" v-model:die="form.die" :model-value="form.roll" label="Dice roll" :invalid="!!errors.roll" :rolled="`1–${dieFaces(form.die)}`" @update:model-value="roll">
          <!-- With a DC the ✓ or ✗ follows from the total. -->
          <template #before>
            <span class="grid shrink-0 place-items-center rounded-l border border-r-0 border-gold bg-leather/60 px-1.5 text-xs font-bold text-cream" aria-hidden="true">DC</span>
            <NumberInput
              v-model="form.dc" aria-label="DC (optional)" placeholder="–" class="w-11 shrink-0 border border-r-0 bg-parchment/90 px-1 text-center text-sm text-ink"
              :class="border('dc')" @update:model-value="decide"
            />
          </template>
          <OutcomeButtons :model-value="form.outcome" label="Passed or failed" @update:model-value="setOutcome" />
        </RollInput>
        <RollInput v-else id="ql-roll" :model-value="form.roll" label="Attack roll" :invalid="!!errors.roll" rolled="d20" @update:model-value="roll">
          <OutcomeButtons :model-value="form.outcome" label="Hit or missed" pass="Hit" fail="Missed" crit="Critical hit" @update:model-value="setOutcome" />
        </RollInput>
        <p v-if="errors.roll || errors.dc || errors.outcome" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.roll ?? errors.dc ?? errors.outcome }}</p>
      </div>

      <!-- [dice][rolled]+[mod]=[total][type]. Only the total is enough. -->
      <div v-if="has('damage') || has('healing')" class="min-w-0 grow basis-104">
        <label for="ql-damage" :class="labelClass">
          {{ has('healing') ? 'Healing' : 'Damage' }}<span v-if="form.outcome === 'crit'" class="ms-1 text-shine normal-case">critical: dice rolled twice</span>
        </label>
        <RollInput id="ql-damage" v-model="form.damage" :label="has('healing') ? 'Healing' : 'Damage'" :invalid="!!errors.damage" rolled="Rolled">
          <template #before>
            <input v-model="form.damageDice" type="text" maxlength="50" aria-label="Dice" placeholder="Dice: 1d8" class="w-24 min-w-0 flex-1 rounded-l border border-gold bg-parchment/90 px-2 text-sm text-ink" />
          </template>
          <input
            v-if="!has('healing')" v-model="form.damageType" type="text" maxlength="50" list="ql-damage-types" aria-label="Damage type" placeholder="Type"
            class="w-28 min-w-0 flex-1 rounded-r border border-l-0 border-gold bg-parchment/90 px-2 text-sm text-ink"
          />
          <span v-else class="grid place-items-center rounded-r border border-l-0 border-gold bg-leather/60 px-2 text-xs text-cream">HP</span>
        </RollInput>
        <datalist id="ql-damage-types"><option v-for="type in DAMAGE_TYPES" :key="type" :value="type" /></datalist>
        <p v-if="errors.damage" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.damage }}</p>
        <p v-for="line in shaken" :key="line" class="mt-1 text-xs font-bold text-shine" role="status">{{ line }}</p>
      </div>

      <template v-if="has('group')">
        <div class="basis-full">
          <span :class="labelClass">Rolls</span>
          <GroupRollFields v-model="form" :people="people" :editing="!!editing" />
          <p v-if="errors.group" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.group }}</p>
        </div>
        <div class="min-w-0 grow basis-44">
          <label for="ql-on-success" :class="labelClass">Who passes…</label>
          <input id="ql-on-success" v-model="form.onSuccess" type="text" maxlength="500" placeholder="Half damage" :class="[inputClass, 'border-gold']" />
        </div>
        <div class="min-w-0 grow basis-44">
          <label for="ql-on-fail" :class="labelClass">Who fails…</label>
          <input id="ql-on-fail" v-model="form.onFail" type="text" maxlength="500" placeholder="Falls into the river, 2d6 damage" :class="[inputClass, 'border-gold']" />
        </div>
      </template>

      <!-- Whose inventory it comes out of (used, gave, sold) -->
      <div v-if="has('from')" class="min-w-0 grow basis-44">
        <label for="ql-from" :class="labelClass">From</label>
        <select id="ql-from" v-model="form.from" :class="[inputClass, border('from')]" @change="ownerChanged">
          <option :value="null">Party inventory</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <p v-if="errors.from" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.from }}</p>
      </div>

      <!-- Items: item + quantity rows. New ones come from the compendium (or are typed), the
           ones that go out from what the owner has. -->
      <div v-if="has('items') || has('stock')" class="min-w-0 grow basis-80">
        <span :class="labelClass">Item(s)</span>
        <div v-for="(row, index) in form.items" :key="keyOf(row)" class="mb-1">
        <div class="flex items-start gap-2">
          <ItemPicker
            v-if="has('items')" :id="`ql-item-${keyOf(row)}`" v-model="row.item" label="" class="min-w-0 flex-1"
            :invalid="!!errors.items" :input-class="`${inputClass} border-gold pe-6`"
          />
          <SearchSelect
            v-else :id="`ql-item-${keyOf(row)}`" :model-value="stockIndex(row)" :options="stockOptions" class="min-w-0 flex-1" :aria-label="`Item ${index + 1}`"
            placeholder="Which item?" :empty-text="form.action === 'used' ? 'Nothing like that to use up' : 'Nothing like that here'" :invalid="!!errors.items" :input-class="`${inputClass} border-gold pe-6`"
            @update:model-value="pickStock(row, $event)"
          />
          <NumberInput v-model="row.quantity" :aria-label="`Item ${index + 1} quantity`" :class="[inputClass, 'border-gold', '!w-20']" />
          <button type="button" class="px-2 py-1 text-cream hover:text-red" :aria-label="`Remove item ${index + 1}`" @click="removeItem(index)">×</button>
        </div>
        <WorthInput v-if="has('items') && row.item" :id="`ql-worth-${keyOf(row)}`" :key="row.item.name" v-model="row.item.value_cp" :item="row.item" class="mt-1 max-w-52 text-cream" />
        </div>
        <button type="button" class="text-xs text-cream underline" @click="addItem">+ another item</button>
        <p v-if="errors.items" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.items }}</p>
      </div>

      <!-- Who gets the items -->
      <div v-if="has('to')" class="min-w-0 grow basis-44">
        <label for="ql-to" :class="labelClass">To</label>
        <select id="ql-to" v-model="recipient" :class="[inputClass, border('to')]">
          <option :value="null">Party inventory</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
          <option v-if="form.kind === 'items'" value="npc">An NPC…</option>
        </select>
        <template v-if="form.toNpc !== null">
          <input v-model="form.toNpc" type="text" maxlength="150" list="ql-npcs" aria-label="Name of the NPC" placeholder="Name of the NPC" class="mt-1" :class="[inputClass, border('to')]" />
          <datalist id="ql-npcs"><option v-for="n in npcNames" :key="n" :value="n" /></datalist>
        </template>
        <p v-if="errors.to" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.to }}</p>
      </div>

      <div v-if="has('gold')" class="min-w-0 grow basis-44">
        <MoneyInput id="ql-gold" v-model="form.gold" v-model:coin="form.goldCoin" :label="goldLabel" />
        <p v-if="goldAfter" class="mt-1 text-xs text-cream" aria-live="polite">
          Party gold {{ formatMoney(goldAfter.now) }} → <b :class="goldAfter.next < 0 ? 'text-[#ff9d92]' : 'text-shine'">{{ formatMoney(goldAfter.next) }}</b>
        </p>
        <p v-if="errors.gold" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.gold }}</p>
      </div>

      <!-- Notes: on every quick log. A single line, since it's one sentence. -->
      <div class="basis-full">
        <label for="ql-note" :class="labelClass">{{ config.noteLabel }}</label>
        <input id="ql-note" v-model="form.note" type="text" maxlength="5000" :placeholder="config.notePlaceholder" :class="[inputClass, border('note')]" />
        <p v-if="errors.note" class="mt-1 text-xs text-[#ff9d92]" role="alert">{{ errors.note }}</p>
      </div>
    </div>

    <!-- Current Entry preview + submit -->
    <div class="flex flex-col gap-2">
      <span :class="labelClass">{{ editing ? `Editing entry #${editing.position}` : 'Current Entry' }}</span>
      <SessionLog :event="preview" preview />

      <p v-if="message" class="text-sm text-[#ff9d92]" role="alert">{{ message }}</p>
      <p v-if="errors.general" class="text-sm text-[#ff9d92]" role="alert">{{ errors.general }}</p>

      <div class="flex flex-wrap justify-end gap-2">
        <ArcaneButton
          v-if="editing"
          type="button"
          size="sm"
          label="Cancel"
          intent="secondary"
          :icon="faXmark"
          iconType="fontawesome"
          @click="emit('cancelEdit')"
        />
        <GlyphButton
          type="submit"
          size="sm"
          class="max-md:min-h-11 max-md:flex-1"
          :loading="saving" :label="saving ? 'Saving…' : editing ? 'Save Entry' : '+ Add Entry'"
          intent="success"
          :icon="faFeatherPointed"
          iconType="fontawesome"
          :disabled="saving"
        />
      </div>
    </div>
  </form>
</template>
