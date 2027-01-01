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
// and the enemies the DM adds, who share one roll. During a fight the same window changes the order: somebody joins
// late, or runs away.
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ started: [] }>()

const store = useGameSessionStore()
const { combat, fighters } = useFighters()
const { sheet } = useSheets()

interface Row { key: number; name: string; characterId: number | null; roll: RollFields }
interface EnemyRow { key: number; name: string; count: string; known: boolean /* already in the fight: its number is settled */ }
const party = ref<Row[]>([])
const enemies = ref<EnemyRow[]>([])
// Our table: all enemies act on one roll. One for each group of identical monsters (the rulebook's
// way) or one for each monster becomes a campaign setting, see NOT_WORKING_YET.md. The log keeps a
// roll for every enemy, so that only changes this window.
const enemyRoll = ref<RollFields>(emptyRoll())
let nextKey = 0
const saving = ref(false)
const message = ref('')

const addEnemy = () => enemies.value.push({ key: nextKey++, name: '', count: '1', known: false })

const isEdit = ref(false)
watch(open, (isOpen) => {
  if (!isOpen) return
  message.value = ''
  isEdit.value = combat.value.active
  const saved = (name: string, isEnemy: boolean) => combat.value.initiative.find((i) => i.name === name && !!i.is_enemy === isEnemy)
  party.value = fighters.value.filter((f) => !f.isEnemy && (!f.absent || f.initiative !== null)).map((f) => {
    const now = saved(f.name, false)
    return { key: nextKey++, name: f.name, characterId: f.characterId, roll: now ? stored(now) : emptyRoll() }
  })
  const fighting = fighters.value.filter((f) => f.isEnemy)
  enemies.value = fighting.map((f) => ({ key: nextKey++, name: f.name, count: '1', known: true }))
  // A fight from before this was one roll has several: then the highest is used for all.
  const now = fighting[0] && saved(fighting[0].name, true)
  enemyRoll.value = now ? stored(now) : emptyRoll()
  if (!isEdit.value) addEnemy()
}, { immediate: true })

// Saved entries always have a roll. One that no d20 can show was a total (older lines kept that),
// so there's nothing to check it against.
function stored(entry: InitiativeEntry): RollFields {
  return entry.roll >= 1 && entry.roll <= 20 ? rollFrom(entry.roll, entry.modifier) : rollFrom(null, null, entry.roll + (entry.modifier ?? 0))
}

// Initiative is a Dexterity check, so the sheet knows the modifier. It may arrive after the roll was typed.
watch(() => party.value.map((r) => (open.value ? sheet(r.characterId) : null)), (sheets) => {
  party.value.forEach((row, i) => {
    const c = sheets[i]
    if (!c || row.roll.modifier !== '' || (isEdit.value && row.roll.total !== '')) return
    row.roll = setRoll(row.roll, 'modifier', String(purposeModifier(c, 'Initiative') ?? 0))
  })
})

const remove = (row: EnemyRow) => (enemies.value = enemies.value.filter((r) => r !== row))
// Players roll their own dice; the DM has enough to do.
const rollForEnemies = () => (enemyRoll.value = setRoll(enemyRoll.value, 'result', String(1 + Math.floor(Math.random() * 20))))

// null = no roll. Without the die the total is the roll, and there is no modifier to add again.
function rolled(roll: RollFields): Pick<InitiativeEntry, 'roll' | 'modifier'> | null {
  const [result, total, modifier] = [toInt(roll.result), toInt(roll.total), toInt(roll.modifier)]
  return total === null ? null : result === null ? { roll: total } : { roll: result, modifier }
}

// Only who has a roll takes part; empty boxes = not in this fight.
const entries = computed<InitiativeEntry[]>(() => {
  const all: InitiativeEntry[] = party.value.flatMap((row) => {
    const roll = rolled(row.roll)
    return roll ? [{ name: row.name, ...roll }] : []
  })
  const roll = rolled(enemyRoll.value)
  for (const row of roll ? enemies.value.filter((r) => r.name.trim()) : []) {
    all.push(...expandEnemies({ name: row.name, ...roll!, is_enemy: true }, toInt(row.count) ?? 1, all.map((e) => e.name)))
  }
  return all
})
const order = computed(() => sortInitiative(entries.value))

const toast = useToastStore()

function problem(): string {
  for (const row of party.value) {
    const wrong = rollError(row.roll, 20)
    if (wrong) return `${row.name}: ${wrong}`
  }
  const wrong = rollError(enemyRoll.value, 20)
  if (wrong) return `Enemies: ${wrong}`
  const named = enemies.value.filter((r) => r.name.trim())
  if (enemies.value.some((r) => r.known && !r.name.trim())) return 'Give the enemy a name, or remove it.'
  if (named.length && !rolled(enemyRoll.value)) return 'The enemies have no roll yet.'
  if (enemies.value.length && !named.length && rolled(enemyRoll.value)) return 'Give the enemy a name.'
  if (named.some((r) => (toInt(r.count) ?? 1) > 30)) return 'At most 30 of the same enemy.'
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
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <label for="init-enemies" class="min-w-0 flex-1 font-bold"><FontAwesomeIcon :icon="faSkull" class="text-[#ff9d92]" /> All enemies</label>
          <RollInput id="init-enemies" v-model="enemyRoll" label="All enemies" :invalid="!!rollError(enemyRoll, 20)" rolled="d20" class="w-60">
            <button type="button" class="grid w-8 cursor-pointer place-items-center rounded-r border border-l-0 border-gold bg-leather text-shine hover:bg-cedar" aria-label="Roll for the enemies" @click="rollForEnemies">
              <FontAwesomeIcon :icon="faDiceD20" />
            </button>
          </RollInput>
        </div>
        <ul class="flex flex-col gap-1.5">
          <li v-for="row in enemies" :key="row.key" class="flex items-center gap-2">
            <input v-model="row.name" type="text" maxlength="100" placeholder="Goblin" aria-label="Name of the enemy" class="tome-input min-w-0 !w-auto flex-1" />
            <span v-if="!row.known" class="flex items-center gap-1 text-sm">×<NumberInput v-model="row.count" :aria-label="`How many: ${row.name || 'enemy'}`" class="tome-input !w-11 text-center" /></span>
            <button type="button" class="px-1 hover:text-[#ff9d92]" :aria-label="`Remove ${row.name || 'this enemy'}`" @click="remove(row)">×</button>
          </li>
        </ul>
        <button type="button" class="tome-button mt-2" @click="addEnemy"><FontAwesomeIcon :icon="faPlus" /> Enemy</button>
        <p class="mt-1 text-xs text-[#cdb994]">One roll for all of them. Goblin × 3 becomes Goblin 1, 2 and 3.</p>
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
