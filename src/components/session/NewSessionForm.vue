<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import TextField from '@/components/auth/TextField.vue'
import IconEdit from '~icons/material-symbols/Edit'
import IconArrowForward from '~icons/material-symbols/ArrowForward'
import RpgIcon from '@/components/common/RpgIcon.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import { useParty } from '@/composables/useParty'
import { attachNamedThing, createSession } from '@/api/sessions'
import { parseApiError } from '@/lib/error'
import type { SessionDraft } from '@/stores/sessionDraft'
import { useToastStore } from '@/stores/toast'

// The New Session form on /game-sessions. On Continue it SAVES the session:
//   Session #          -> game_sessions.session_number
//   Session Name       -> game_sessions.title
//   Real World Location-> game_sessions.real_world_location
//   Notes              -> game_sessions.notes
//   Forgotten Realms   -> no column on game_sessions: it's a row in forgotten_realms_location,
//                         linked through session_locations (POST .../locations)
//   Characters Present -> session_participants
//   session_date       -> required column but not on the form: today's date
const props = defineProps<{
  campaignId: string
  // Session numbers already used in this campaign (from the sessions list).
  usedNumbers: number[]
}>()
const emit = defineEmits<{ created: [draft: SessionDraft]; cancel: [] }>()

// Same rule as the API (GameSessionController::store): highest number so far + 1.
const nextNumber = computed(() => Math.max(0, ...props.usedNumbers) + 1)

// The number is shown read-only until the pen button is clicked. Kept as a string because
// that's what an <input> works with; null = "use the automatic number".
const customNumber = ref<string | null>(null)
const editingNumber = computed(() => customNumber.value !== null)
const numberInput = ref<HTMLElement | null>(null)
// TextField's v-model needs a plain string, so this bridges the nullable ref.
const numberModel = computed({
  get: () => customNumber.value ?? '',
  set: (value: string) => (customNumber.value = String(value)),
})

const title = ref('')
const realWorldLocation = ref('')
const forgottenRealms = ref('')
const notes = ref('')

// Characters Present. Everybody is here until somebody is taken off: that's one click less on most
// evenings. Players without a character can't be saved, there is nothing to point at yet.
const { party } = useParty()
const players = computed(() => party.value.filter((p) => p.characterId !== null))
const absent = ref<number[]>([])
const present = computed(() => players.value.map((p) => p.characterId!).filter((id) => !absent.value.includes(id)))
function toggle(id: number) {
  absent.value = absent.value.includes(id) ? absent.value.filter((a) => a !== id) : [...absent.value, id]
}
const errors = ref<Record<string, string>>({})
const message = ref('')
const saving = ref(false)

// If the session saved but attaching the location failed, a retry must not create a
// second session: remember the one we already made.
let created: { session_id: string; session_number: number } | null = null

async function editNumber() {
  customNumber.value = String(nextNumber.value)
  await nextTick()
  numberInput.value?.querySelector('input')?.focus()
}

function resetNumber() {
  customNumber.value = null
  delete errors.value.sessionNumber
}

// Checks the same limits as the API (GameSessionRequest) before sending anything.
function validate(): boolean {
  errors.value = {}

  if (editingNumber.value) {
    const number = Number(String(customNumber.value).trim())
    if (!Number.isInteger(number) || number < 1 || number > 32767) {
      errors.value.sessionNumber = 'Use a whole number from 1 to 32767.'
    } else if (props.usedNumbers.includes(number)) {
      errors.value.sessionNumber = `Session ${number} already exists in this campaign.`
    }
  }
  if (!title.value.trim()) errors.value.title = 'Give the session a name.'
  if (title.value.length > 150) errors.value.title = 'At most 150 characters.'
  if (realWorldLocation.value.length > 150) errors.value.realWorldLocation = 'At most 150 characters.'
  if (forgottenRealms.value.length > 150) errors.value.forgottenRealms = 'At most 150 characters.'

  return Object.keys(errors.value).length === 0
}

// Laravel field names -> this form's inputs.
const API_FIELDS: Record<string, string> = {
  session_number: 'sessionNumber',
  title: 'title',
  real_world_location: 'realWorldLocation',
  notes: 'notes',
  participants: 'participants',
  name: 'forgottenRealms', // from the locations endpoint
}

const toast = useToastStore()

async function submit() {
  if (saving.value || !validate()) return
  saving.value = true
  message.value = ''

  try {
    if (!created) {
      created = await createSession(props.campaignId, {
        // Only send a number the user picked; otherwise the server takes highest + 1,
        // which can't collide with someone creating a session at the same moment.
        ...(editingNumber.value ? { session_number: Number(customNumber.value) } : {}),
        title: title.value.trim(),
        real_world_location: realWorldLocation.value.trim() || null,
        notes: notes.value.trim() || null,
        participants: present.value,
        session_date: new Date().toLocaleDateString('en-CA'), // YYYY-MM-DD in local time
      })
    }

    if (forgottenRealms.value.trim()) {
      await attachNamedThing(created.session_id, 'locations', { name: forgottenRealms.value.trim() })
    }

    toast.success(`Session ${created.session_number} created`, title.value.trim())
    emit('created', {
      sessionId: created.session_id,
      campaignId: props.campaignId,
      sessionNumber: created.session_number,
      title: title.value.trim(),
      realWorldLocation: realWorldLocation.value.trim(),
      forgottenRealms: forgottenRealms.value.trim(),
      notes: notes.value.trim(),
    })
  } catch (err) {
    const parsed = parseApiError(err)
    message.value = created
      ? `Session ${created.session_number} was saved, but the Forgotten Realms location wasn't: ${parsed.message}`
      : parsed.message
    toast.error('Could not create the session', message.value)
    for (const [key, messages] of Object.entries(parsed.fields)) {
      const field = API_FIELDS[key]
      if (field && messages[0]) errors.value[field] = messages[0]
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submit" @keydown.esc="emit('cancel')">
    <!-- Session #: automatic, or overridden with the pen button -->
    <div class="mb-5">
      <div v-if="!editingNumber" class="flex items-center gap-2">
        <span class="font-tavern text-xl font-bold text-crimson">Session #{{ nextNumber }}</span>
        <button
          type="button"
          class="rounded p-1 text-almond hover:bg-gold/30 hover:text-leather"
          aria-label="Change the session number"
          @click="editNumber"
        >
          <IconEdit />
        </button>
      </div>
      <div v-else ref="numberInput" class="flex items-end gap-2">
        <TextField id="new-session-number" v-model="numberModel" label="Session #" type="number" :errors="errors.sessionNumber" />
        <button type="button" class="mb-5 text-sm whitespace-nowrap text-almond underline" @click="resetNumber">
          Use #{{ nextNumber }}
        </button>
      </div>
      <p v-if="!editingNumber && errors.sessionNumber" class="text-sm text-red" role="alert">{{ errors.sessionNumber }}</p>
    </div>

    <TextField id="new-session-title" v-model="title" label="Session Name" :errors="errors.title" required />
    <TextField id="new-session-real-world" v-model="realWorldLocation" label="Real World Location" :errors="errors.realWorldLocation" />
    <TextField id="new-session-forgotten-realms" v-model="forgottenRealms" label="Forgotten Realms" :errors="errors.forgottenRealms" />

    <fieldset v-if="players.length" class="mb-5">
      <legend class="mb-1.5 font-tavern text-sm font-bold text-stone">Characters Present <span class="font-normal">({{ present.length }} of {{ players.length }})</span></legend>
      <div class="flex flex-wrap gap-2">
        <label v-for="p in players" :key="p.userId" class="relative max-w-full cursor-pointer">
          <input :checked="present.includes(p.characterId!)" class="peer sr-only" type="checkbox" @change="toggle(p.characterId!)" />
          <span class="flex min-h-8 items-center gap-1.5 rounded-lg border border-paper-edge bg-parchment/80 px-2.5 text-sm font-semibold wrap-anywhere transition-colors duration-200 peer-checked:border-green peer-checked:bg-green peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold">
            <RpgIcon name="helmet" />
            <span class="flex flex-col py-0.5 leading-tight">
              <span>{{ p.name }}</span>
              <span v-if="p.className" class="text-[11px] font-normal opacity-70">{{ p.className }}</span>
            </span>
          </span>
        </label>
      </div>
      <p v-if="errors.participants" class="mt-1 text-sm text-red" role="alert">{{ errors.participants }}</p>
    </fieldset>

    <!-- Notes: a textarea styled like TextField (game_sessions.notes is a long text) -->
    <div class="mb-5 w-full">
      <label for="new-session-notes" class="mb-1 block font-tavern text-sm font-bold text-stone">Notes</label>
      <textarea
        id="new-session-notes"
        v-model="notes"
        rows="4"
        placeholder="Anything to remember before the session starts"
        class="block w-full resize-y border-0 border-b-2 bg-transparent px-0 py-2 text-heading focus:border-gold focus:ring-0 focus:outline-none"
        :class="errors.notes ? 'border-red' : 'border-stone'"
      ></textarea>
      <p v-if="errors.notes" class="mt-1 font-playfair text-sm text-red" role="alert">{{ errors.notes }}</p>
    </div>

    <p v-if="message" class="mb-3 text-sm text-red" role="alert">{{ message }}</p>

    <div class="flex gap-2">
      <GlyphButton
        type="submit"
        :disabled="saving"
        :loading="saving" :label="saving ? 'Saving…' : 'Continue'"
        intent="success"
        iconType="material"
        :icon="IconArrowForward"
      />
      <button type="button" class="rounded border border-stone px-4 py-1.5 text-leather" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
