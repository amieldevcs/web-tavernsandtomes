<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { faXmark } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import { useGameSessionStore } from '@/stores/gameSession'
import { sortInitiative } from '@/lib/initiative'
import { COMBAT_START } from '@/lib/combat'
import { useParty } from '@/composables/useParty'
import { toInt } from '@/lib/quickLog'
import { parseApiError } from '@/lib/error'
import type { InitiativeEntry } from '@/types/session'
import { useToastStore } from '@/stores/toast'

// "Roll initiative" popup. Uses the native <dialog> element: showModal() gives us the
// backdrop, focus trapping, and Esc-to-close for free, with no library.
// One row per party character (useParty) with a box for the roll.
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ started: [] }>()

const store = useGameSessionStore()

const dialog = ref<HTMLDialogElement | null>(null)
const { names: partyNames } = useParty()
// The party's characters at the moment the modal opened (one row each).
const fighters = ref<string[]>([])
const rolls = ref<Record<string, string | number>>({})
const saving = ref(false)
const message = ref('')

watch(open, (isOpen) => {
  if (isOpen) {
    fighters.value = [...partyNames.value]
    rolls.value = Object.fromEntries(fighters.value.map((name) => [name, '']))
    message.value = ''
    dialog.value?.showModal()
  } else {
    dialog.value?.close()
  }
})

// rolls[name] is a number once typed (v-model on type="number"), '' when empty.

// Only characters with a roll take part; an empty box = not in this fight.
const entries = computed<InitiativeEntry[]>(() =>
  fighters.value.flatMap((name) => {
    const roll = toInt(rolls.value[name] ?? '')
    return roll === null ? [] : [{ name, roll }]
  }),
)
const order = computed(() => sortInitiative(entries.value))

const toast = useToastStore()

async function save() {
  if (entries.value.length === 0) {
    message.value = 'Enter at least one roll.'
    return
  }
  saving.value = true
  message.value = ''
  try {
    // ONE combat line holds the whole initiative order; combat state is derived from it.
    await store.addEvent({
      log_type: 'combat',
      log_action: COMBAT_START,
      round: 1,
      details: { initiative: entries.value },
    })
    open.value = false
    toast.warning('Combat started', 'Roll for initiative is logged. Round 1!')
    emit('started')
  } catch (err) {
    message.value = parseApiError(err).message
    toast.error('Could not start combat', message.value)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(32rem,95vw)] rounded-lg border-2 border-gold bg-parchment p-5 text-ink backdrop:bg-ink/70"
    aria-labelledby="initiative-title"
    @close="open = false"
  >
    <h2 id="initiative-title" class="mb-3 font-tavern text-2xl font-bold text-crimson">Roll Initiative</h2>

    <form class="flex flex-col gap-3" @submit.prevent="save">
      <p v-if="fighters.length === 0" class="text-sm text-stone">No characters in this party yet.</p>
      <ul v-else class="flex flex-col gap-2">
        <li v-for="name in fighters" :key="name" class="flex items-center justify-between gap-3">
          <label :for="`init-${name}`" class="font-bold">{{ name }}</label>
          <input
            :id="`init-${name}`"
            v-model="rolls[name]"
            type="number"
            min="-20"
            max="100"
            placeholder="Roll"
            class="w-24 rounded border border-gold bg-parchment/80 p-1 text-sm text-ink"
          />
        </li>
      </ul>

      <div v-if="order.length" class="rounded bg-leather/10 p-2 text-sm">
        <b>Order:</b>
        <ol class="mt-1 flex flex-wrap gap-1">
          <li v-for="(row, i) in order" :key="row.name" class="rounded bg-leather px-2 py-0.5 text-cream">
            {{ i + 1 }}. {{ row.name }} ({{ row.total }})
          </li>
        </ol>
      </div>

      <p v-if="message" class="text-sm text-red" role="alert">{{ message }}</p>

      <div class="flex justify-end gap-2">
        <ArcaneButton type="button" label="Cancel" intent="secondary" :icon="faXmark" iconType="fontawesome" @click="open = false" />
        <GlyphButton
          type="submit"
          :label="saving ? 'Starting…' : 'Start Combat'"
          intent="danger"
          icon="crossed-swords"
          iconType="rpg"
          :disabled="saving"
        />
      </div>
    </form>
  </dialog>
</template>
