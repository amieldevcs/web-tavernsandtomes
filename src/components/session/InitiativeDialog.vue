<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { faDiceD20, faPlus, faSkull, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import NumberInput from '@/components/common/NumberInput.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import RollInput from './RollInput.vue'
import { useFighters } from '@/composables/useFighters'
import { useSheets } from '@/composables/useSheets'
import { useGameSessionStore } from '@/stores/gameSession'
import { expandEnemies, sortInitiative } from '@/lib/initiative'
import { COMBAT_START } from '@/lib/combat'
import { purposeModifier } from '@/lib/checks'
import { emptyRoll, rollError, rollFrom, setRoll, toInt, type RollFields } from '@/lib/rolls'
import { parseApiError } from '@/lib/error'
import type { InitiativeEntry } from '@/types/session'
import { useToastStore } from '@/stores/toast'

// "Roll initiative": one row for every character at the table, with the modifier from the sheet,
// and the enemies the DM adds. During a fight the same window changes the order: somebody joins
// late, or runs away.
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ started: [] }>()

const store = useGameSessionStore()
const { combat, fighters } = useFighters()
const { sheet } = useSheets()

interface Row { key: number; name: string; characterId: number | null; isEnemy: boolean; count: string; roll: RollFields; kin?: number /* the same kind of monster; its number and name are settled */ }
const rows = ref<Row[]>([])
let nextKey = 0
const saving = ref(false)
const message = ref('')

const isEdit = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  message.value = ''
  isEdit.value = combat.value.active
  rows.value = fighters.value.filter((f) => !f.absent || f.initiative !== null).map((f) => {
    const now = combat.value.initiative.find((i) => i.name === f.name && !!i.is_enemy === f.isEnemy)
    // Older lines keep the total as the roll, so there's nothing to check it against.
    return { key: nextKey++, name: f.name, characterId: f.characterId, isEnemy: f.isEnemy, count: '1', ...(f.isEnemy && { kin: -1 }), roll: now ? stored(now) : emptyRoll() }
  })
  if (!isEdit.value) addEnemy()
}, { immediate: true })

// Saved entries always have a roll. One that no d20 can show was a total.
function stored(entry: InitiativeEntry): RollFields {
  return entry.roll >= 1 && entry.roll <= 20 ? rollFrom(entry.roll, entry.modifier) : rollFrom(null, null, entry.roll + (entry.modifier ?? 0))
}

// Initiative is a Dexterity check, so the sheet knows the modifier. It may arrive after the roll was typed.
watch(() => rows.value.map((r) => (open.value ? sheet(r.characterId) : null)), (sheets) => {
  rows.value.forEach((row, i) => {
    const c = sheets[i]
    if (!c || row.roll.modifier !== '' || (isEdit.value && row.roll.total !== '')) return
    row.roll = setRoll(row.roll, 'modifier', String(purposeModifier(c, 'Initiative') ?? 0))
  })
})

const party = computed(() => rows.value.filter((r) => !r.isEnemy))
const enemies = computed(() => rows.value.filter((r) => r.isEnemy))
const addEnemy = () => rows.value.push({ key: nextKey++, name: '', characterId: null, isEnemy: true, count: '1', roll: emptyRoll() })
const remove = (row: Row) => (rows.value = rows.value.filter((r) => r !== row))

// "Goblin × 3" becomes three rows, so each has its own roll.
function split(row: Row) {
  const count = toInt(row.count) ?? 1
  if (!row.name.trim() || count < 2 || count > 30) return
  const others = rows.value.filter((r) => r !== row).map((r) => r.name)
  const names = expandEnemies({ name: row.name, roll: 0 }, count, others).map((e) => e.name)
  Object.assign(row, { name: names[0], count: '1', kin: row.key })
  const modifier = setRoll(emptyRoll(), 'modifier', row.roll.modifier)
  rows.value.splice(rows.value.indexOf(row) + 1, 0, ...names.slice(1).map((name): Row => ({ ...row, key: nextKey++, name, roll: { ...modifier } })))
}
// The same monsters have the same Dexterity: a modifier typed for one is for all of them, except
// where somebody made it different.
function setEnemyRoll(row: Row, roll: RollFields) {
  const [old, next] = [row.roll.modifier, roll.modifier]
  row.roll = roll
  if (old === next || row.kin !== row.key) return
  for (const r of enemies.value) if (r !== row && r.kin === row.kin && r.roll.modifier === old) r.roll = setRoll(r.roll, 'modifier', next)
}
const unrolled = computed(() => enemies.value.filter((r) => r.name.trim() && r.roll.total === ''))
// Players roll their own dice; the DM has enough to do.
const rollFor = (row: Row) => (row.roll = setRoll(row.roll, 'result', String(1 + Math.floor(Math.random() * 20))))

// Only who has a roll takes part; empty boxes = not in this fight.
const entries = computed<InitiativeEntry[]>(() => {
  const all: InitiativeEntry[] = []
  for (const row of rows.value) {
    const [result, total, modifier] = [toInt(row.roll.result), toInt(row.roll.total), toInt(row.roll.modifier)]
    if (total === null || !row.name.trim()) continue
    // Without the die the total is the roll, and there is no modifier to add again.
    const entry = { name: row.name.trim(), ...(result === null ? { roll: total } : { roll: result, modifier }), ...(row.isEnemy && { is_enemy: true }) }
    all.push(...(row.isEnemy ? expandEnemies(entry, toInt(row.count) ?? 1, all.map((e) => e.name)) : [entry]))
  }
  return all
})
const order = computed(() => sortInitiative(entries.value))

const toast = useToastStore()

function problem(): string {
  for (const row of rows.value) {
    const wrong = rollError(row.roll, 20)
    if (wrong) return `${row.name || 'Enemy'}: ${wrong}`
    if (row.isEnemy && !row.name.trim() && toInt(row.roll.total) !== null) return 'Give the enemy a name.'
    if (row.isEnemy && row.name.trim() && toInt(row.roll.total) === null) return `${row.name.trim()} has no roll yet.`
    if (row.isEnemy && (toInt(row.count) ?? 1) > 30) return 'At most 30 of the same enemy.'
  }
  return entries.value.length ? '' : 'Enter at least one roll.'
}

async function save() {
  if (saving.value) return
  message.value = problem()
  if (message.value) return
  saving.value = true
  try {
    // ONE combat line holds the whole initiative order; combat state is derived from it.
    const line = { log_type: 'combat' as const, log_action: COMBAT_START, round: 1, details: { initiative: entries.value } }
    if (isEdit.value && combat.value.startId) {
      await store.editEvent(combat.value.startId, line)
      toast.success('Initiative changed')
    } else {
      await store.addEvent(line)
      toast.warning('Combat started', 'Roll for initiative is logged. Round 1!')
      emit('started')
    }
    open.value = false
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error(isEdit.value ? 'Could not change the initiative' : 'Could not start combat', message.value)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <TavernDialog v-model:open="open" :title="isEdit ? 'Change Initiative' : 'Roll Initiative'" size="md">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="save">
      <fieldset class="min-w-0">
        <legend class="tome-label">Party</legend>
        <p v-if="party.length === 0" class="text-sm">No characters in this party yet.</p>
        <ul class="flex flex-col gap-1.5">
          <li v-for="row in party" :key="row.key" class="flex items-center gap-2">
            <label :for="`init-${row.key}`" class="min-w-0 flex-1 truncate font-bold">{{ row.name }}</label>
            <RollInput :id="`init-${row.key}`" v-model="row.roll" :label="row.name" :invalid="!!rollError(row.roll, 20)" rolled="d20" class="w-44 sm:w-60" />
          </li>
        </ul>
        <p class="mt-1 text-xs text-[#cdb994]">No roll = not in this fight.</p>
      </fieldset>

      <fieldset class="min-w-0">
        <legend class="tome-label">Enemies</legend>
        <ul class="flex flex-col gap-1.5">
          <li v-for="row in enemies" :key="row.key" class="flex flex-wrap items-center gap-2">
            <FontAwesomeIcon :icon="faSkull" class="text-[#ff9d92]" />
            <input v-model="row.name" type="text" maxlength="100" placeholder="Goblin" aria-label="Name of the enemy" class="tome-input min-w-0 !w-auto flex-1" @change="split(row)" />
            <span v-if="row.kin === undefined" class="flex items-center gap-1 text-sm">×<NumberInput v-model="row.count" :aria-label="`How many: ${row.name || 'enemy'}`" class="tome-input !w-11 text-center" @change="split(row)" /></span>
            <RollInput :model-value="row.roll" :label="row.name || 'Enemy'" :invalid="!!rollError(row.roll, 20)" rolled="d20" class="w-60" @update:model-value="setEnemyRoll(row, $event)">
              <button type="button" class="grid w-8 cursor-pointer place-items-center rounded-r border border-l-0 border-gold bg-leather text-shine hover:bg-cedar" :aria-label="`Roll for ${row.name || 'this enemy'}`" @click="rollFor(row)">
                <FontAwesomeIcon :icon="faDiceD20" />
              </button>
            </RollInput>
            <button type="button" class="px-1 hover:text-[#ff9d92]" :aria-label="`Remove ${row.name || 'this enemy'}`" @click="remove(row)">×</button>
          </li>
        </ul>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" class="tome-button" @click="addEnemy"><FontAwesomeIcon :icon="faPlus" /> Enemy</button>
          <button v-if="unrolled.length > 1" type="button" class="tome-button" @click="unrolled.forEach(rollFor)"><FontAwesomeIcon :icon="faDiceD20" /> Roll for all {{ unrolled.length }}</button>
        </div>
        <p class="mt-1 text-xs text-[#cdb994]">Goblin × 3 becomes Goblin 1, 2 and 3, each with their own roll.</p>
      </fieldset>

      <div v-if="order.length" class="rounded bg-leather/60 p-2 text-sm">
        <b>Order:</b>
        <ol class="mt-1 grid grid-cols-4 gap-1 max-md:grid-cols-2">
          <li v-for="(row, i) in order" :key="row.name" class="rounded border bg-dark-brown px-2 py-0.5 text-cream" :class="row.is_enemy ? 'border-red' : 'border-gold'">
            {{ i + 1 }}. {{ row.name }} [{{ row.total }}]
          </li>
        </ol>
      </div>

      <p v-if="message" class="tome-error" role="alert">{{ message }}</p>

      <div class="flex flex-wrap justify-end gap-2">
        <ArcaneButton type="button" label="Cancel" intent="secondary" :icon="faXmark" iconType="fontawesome" @click="open = false" />
        <GlyphButton
          type="submit"
          :loading="saving" :label="saving ? 'Saving…' : isEdit ? 'Save Order' : 'Start Combat'"
          intent="danger"
          icon="crossed-swords"
          iconType="rpg"
          :disabled="saving"
        />
      </div>
    </form>
  </TavernDialog>
</template>
