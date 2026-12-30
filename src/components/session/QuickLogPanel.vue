<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { faCheck, faFeatherPointed, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import SessionLog from '@/components/session/SessionLog.vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { useInventoryStore } from '@/stores/inventory'
import { useGameSessionStore } from '@/stores/gameSession'
import { isUsable } from '@/lib/items'
import { parseApiError } from '@/lib/error'
import { useParty } from '@/composables/useParty'
import {
  QUICK_LOG_KINDS,
  actionOption,
  buildPayload,
  emptyForm,
  fieldsFor,
  formFromEvent,
  groupErrors,
  previewEvent,
  validateForm,
  type FieldGroup,
  type ItemRow,
  type QuickLogForm,
  type QuickLogKind,
  PURPOSE_OPTIONS,
} from '@/lib/quickLog'
import type { ItemChoice } from '@/types/inventory'
import { DICE, dieFaces, type SessionEvent } from '@/types/session'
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
const emit = defineEmits<{ saved: [event: SessionEvent]; cancelEdit: [] }>()

const store = useGameSessionStore()
const { names: partyNames } = useParty()

// The party's characters for the dropdowns. A line being edited may name someone who isn't
// in the party any more (or an old name): keep it as an option so editing doesn't blank it.
function withCurrent(current: string): string[] {
  return current && !partyNames.value.includes(current) ? [...partyNames.value, current] : partyNames.value
}
const characterOptions = computed(() => withCurrent(form.value.character))

const form = ref<QuickLogForm>(emptyForm(props.kind))
const errors = ref<Record<string, string>>({})
const message = ref('')
const saving = ref(false)
const fieldsEl = ref<HTMLElement | null>(null)

// A new kind (button clicked) or a line opened for edit -> fresh form.
watch(
  () => [props.kind, props.editing] as const,
  () => {
    form.value = (props.editing && formFromEvent(props.editing)) || emptyForm(props.kind)
    errors.value = {}
    message.value = ''
  },
)

const config = computed(() => QUICK_LOG_KINDS[form.value.kind])
const groups = computed(() => fieldsFor(form.value.kind, form.value.action))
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
const inventory = useInventoryStore()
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
      form.value = { ...emptyForm(props.kind), action }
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

// Pass / Fail toggle (skill checks). `on` = the look of the selected button.
const OUTCOMES = [
  { value: 'pass', label: 'Pass', icon: faCheck, on: 'bg-green text-ink' },
  { value: 'fail', label: 'Fail', icon: faXmark, on: 'bg-red text-cream' },
] as const

const inputClass = 'w-full rounded border bg-parchment/90 p-1.5 text-sm text-ink'
const labelClass = 'mb-1 block text-xs font-bold tracking-wide text-cream uppercase'
const border = (key: string) => (errors.value[key] ? 'border-red' : 'border-gold')
</script>

<template>
  <form class="grid gap-6 lg:grid-cols-[3fr_2fr]" novalidate @submit.prevent="submit" @keydown.esc="editing && emit('cancelEdit')">
    <!-- Fields -->
    <div ref="fieldsEl" class="grid content-start gap-x-4 gap-y-4 sm:grid-cols-2 xl:grid-cols-3" :class="{ 'lg:grid-cols-3': has('gold') }">
      <!-- Character: a plain dropdown of the party's characters (useParty) -->
      <div v-if="config.character !== 'none'">
        <label for="ql-character" :class="labelClass">{{ actionOption(form.kind, form.action)?.by ?? 'Character' }}</label>
        <select id="ql-character" v-model="form.character" :class="[inputClass, border('character')]" @change="characterPicked">
          <option value="">{{ config.character === 'party' ? 'Party' : 'Select a character' }}</option>
          <option v-for="name in characterOptions" :key="name" :value="name">{{ name }}</option>
        </select>
        <p v-if="errors.character" class="mt-1 text-xs text-red" role="alert">{{ errors.character }}</p>
      </div>

      <!-- Action: only kinds with several actions (Travel, Loot) -->
      <div v-if="config.actions">
        <label for="ql-action" :class="labelClass">Action</label>
        <select id="ql-action" v-model="form.action" :class="[inputClass, border('action')]">
          <option v-for="option in config.actions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="errors.action" class="mt-1 text-xs text-red" role="alert">{{ errors.action }}</p>
      </div>

      <!-- Whose money it is, right of the action -->
      <div v-if="has('gold')">
        <label for="ql-purse" :class="labelClass">Purse</label>
        <select id="ql-purse" v-model="form.goldCharacter" :class="[inputClass, 'border-gold']">
          <option :value="null">Party gold</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>

      <div v-if="has('destination')" class="sm:col-span-2 xl:col-span-1">
        <label for="ql-destination" :class="labelClass">Destination</label>
        <input id="ql-destination" v-model="form.destination" type="text" maxlength="150" placeholder="Where did the party go?" :class="[inputClass, border('destination')]" />
        <p v-if="errors.destination" class="mt-1 text-xs text-red" role="alert">{{ errors.destination }}</p>
      </div>

      <div v-if="has('purpose')">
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
        <p v-if="errors.purpose" class="mt-1 text-xs text-red" role="alert">{{ errors.purpose }}</p>
      </div>

      <template v-if="has('spell')">
        <div>
          <label for="ql-spell" :class="labelClass">Spell</label>
          <input id="ql-spell" v-model="form.spellName" type="text" maxlength="100" placeholder="Fireball" :class="[inputClass, border('spell')]" />
          <p v-if="errors.spell" class="mt-1 text-xs text-red" role="alert">{{ errors.spell }}</p>
        </div>
        <div>
          <label for="ql-spell-level" :class="labelClass">Spell level</label>
          <input id="ql-spell-level" v-model="form.spellLevel" type="number" min="0" max="9" placeholder="0 = cantrip" :class="[inputClass, border('spell')]" />
        </div>
      </template>

      <div v-if="has('target')">
        <label for="ql-target" :class="labelClass">Target</label>
        <input id="ql-target" v-model="form.target" type="text" maxlength="100" placeholder="Goblin boss" :class="[inputClass, border('target')]" />
        <p v-if="errors.target" class="mt-1 text-xs text-red" role="alert">{{ errors.target }}</p>
      </div>

      <div v-if="has('status')">
        <label for="ql-status" :class="labelClass">Status</label>
        <input id="ql-status" v-model="form.status" type="text" maxlength="100" placeholder="Poisoned, prone…" :class="[inputClass, border('status')]" />
        <p v-if="errors.status" class="mt-1 text-xs text-red" role="alert">{{ errors.status }}</p>
      </div>

      <!-- Damage right after Target (or Status), so the form reads like the log line:
           "Goblin for 35 dmg". Optional: no damage on an attack/spell = Missed. -->
      <div v-if="has('damage')">
        <label for="ql-damage" :class="labelClass">Damage</label>
        <input id="ql-damage" v-model="form.damage" type="number" min="0" :placeholder="config.missable ? 'Empty = missed' : '7'" :class="[inputClass, border('damage')]" />
        <p v-if="errors.damage" class="mt-1 text-xs text-red" role="alert">{{ errors.damage }}</p>
      </div>

      <!-- Dice roll: die + result + modifier -->
      <div v-if="has('roll')" class="sm:col-span-2 xl:col-span-1">
        <span :class="labelClass">Dice roll</span>
        <div class="flex gap-2">
          <select v-model="form.die" aria-label="Die" :class="[inputClass, 'border-gold', '!w-24']">
            <option v-for="die in DICE" :key="die" :value="die">{{ die }}</option>
          </select>
          <input v-model="form.rollResult" type="number" min="1" :max="dieFaces(form.die)" :placeholder="`1–${dieFaces(form.die)}`" aria-label="Roll result" :class="[inputClass, border('roll')]" />
          <input v-model="form.rollModifier" type="number" placeholder="Mod" aria-label="Roll modifier" :class="[inputClass, border('roll'), '!w-20']" />
        </div>
        <p v-if="errors.roll" class="mt-1 text-xs text-red" role="alert">{{ errors.roll }}</p>
      </div>

      <div v-if="has('outcome')">
        <!-- Toggle instead of a dropdown: one click. Clicking the lit button again clears it
             (outcome not recorded), so the three states of the old dropdown are kept. -->
        <span id="ql-outcome-label" :class="labelClass">Pass / Fail</span>
        <div
          role="group"
          aria-labelledby="ql-outcome-label"
          class="inline-flex overflow-hidden rounded border bg-parchment/90"
          :class="errors.outcome ? 'border-red' : 'border-gold'"
        >
          <button
            v-for="opt in OUTCOMES"
            :key="opt.value"
            type="button"
            class="flex items-center gap-1.5 px-4 py-1.5 text-sm font-bold transition-colors duration-150 not-first:border-s not-first:border-gold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
            :class="form.outcome === opt.value ? opt.on : 'text-almond hover:bg-gold/20'"
            :aria-pressed="form.outcome === opt.value"
            @click="form.outcome = form.outcome === opt.value ? '' : opt.value"
          >
            <FontAwesomeIcon :icon="opt.icon" class="size-3.5" />
            {{ opt.label }}
          </button>
        </div>
        <p v-if="errors.outcome" class="mt-1 text-xs text-red" role="alert">{{ errors.outcome }}</p>
      </div>


      <!-- Whose inventory it comes out of (used, gave, sold) -->
      <div v-if="has('from')">
        <label for="ql-from" :class="labelClass">From</label>
        <select id="ql-from" v-model="form.from" :class="[inputClass, border('from')]" @change="ownerChanged">
          <option :value="null">Party inventory</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <p v-if="errors.from" class="mt-1 text-xs text-red" role="alert">{{ errors.from }}</p>
      </div>

      <!-- Items: item + quantity rows. New ones come from the compendium (or are typed), the
           ones that go out from what the owner has. -->
      <div v-if="has('items') || has('stock')" class="sm:col-span-2">
        <span :class="labelClass">Item(s)</span>
        <div v-for="(row, index) in form.items" :key="keyOf(row)" class="mb-1 flex items-start gap-2">
          <ItemPicker
            v-if="has('items')" :id="`ql-item-${keyOf(row)}`" v-model="row.item" label="" class="min-w-0 flex-1"
            :invalid="!!errors.items" :input-class="`${inputClass} border-gold pe-6`"
          />
          <SearchSelect
            v-else :id="`ql-item-${keyOf(row)}`" :model-value="stockIndex(row)" :options="stockOptions" class="min-w-0 flex-1" :aria-label="`Item ${index + 1}`"
            placeholder="Which item?" :empty-text="form.action === 'used' ? 'Nothing like that to use up' : 'Nothing like that here'" :invalid="!!errors.items" :input-class="`${inputClass} border-gold pe-6`"
            @update:model-value="pickStock(row, $event)"
          />
          <input v-model="row.quantity" type="number" min="1" :aria-label="`Item ${index + 1} quantity`" :class="[inputClass, 'border-gold', '!w-20']" />
          <button type="button" class="px-2 py-1 text-cream hover:text-red" :aria-label="`Remove item ${index + 1}`" @click="removeItem(index)">×</button>
        </div>
        <button type="button" class="text-xs text-cream underline" @click="addItem">+ another item</button>
        <p v-if="errors.items" class="mt-1 text-xs text-red" role="alert">{{ errors.items }}</p>
      </div>

      <!-- Who gets the items -->
      <div v-if="has('to')">
        <label for="ql-to" :class="labelClass">To</label>
        <select id="ql-to" v-model="form.to" :class="[inputClass, border('to')]">
          <option :value="null">Party inventory</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <p v-if="errors.to" class="mt-1 text-xs text-red" role="alert">{{ errors.to }}</p>
      </div>

      <div v-if="has('gold')">
        <MoneyInput id="ql-gold" v-model="form.gold" v-model:coin="form.goldCoin" :label="goldLabel" />
        <p v-if="errors.gold" class="mt-1 text-xs text-red" role="alert">{{ errors.gold }}</p>
      </div>

      <!-- Notes: on every quick log. A single line, since it's one sentence. -->
      <div class="sm:col-span-2 xl:col-span-3" :class="{ 'lg:col-span-3': has('gold') }">
        <label for="ql-note" :class="labelClass">{{ config.noteLabel }}</label>
        <input id="ql-note" v-model="form.note" type="text" maxlength="5000" :placeholder="config.notePlaceholder" :class="[inputClass, border('note')]" />
        <p v-if="errors.note" class="mt-1 text-xs text-red" role="alert">{{ errors.note }}</p>
      </div>
    </div>

    <!-- Current Entry preview + submit -->
    <div class="flex flex-col gap-2">
      <span :class="labelClass">{{ editing ? `Editing entry #${editing.position}` : 'Current Entry' }}</span>
      <SessionLog :event="preview" preview />

      <p v-if="message" class="text-sm text-red" role="alert">{{ message }}</p>
      <p v-if="errors.general" class="text-sm text-red" role="alert">{{ errors.general }}</p>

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
          :label="saving ? 'Saving…' : editing ? 'Save Entry' : '+ Add Entry'"
          intent="success"
          :icon="faFeatherPointed"
          iconType="fontawesome"
          :disabled="saving"
        />
      </div>
    </div>
  </form>
</template>
