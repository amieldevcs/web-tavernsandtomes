<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import CharactersPresent from './CharactersPresent.vue'
import { useParty } from '@/composables/useParty'
import { parseApiError } from '@/lib/error'
import { useGameSessionStore } from '@/stores/gameSession'
import { useToastStore } from '@/stores/toast'

// Who is at the table, after the session started: somebody comes late or has to go. It only decides
// who is offered first (absent characters are dimmed, and left out of a new Roll Initiative); what
// they did before stays in the log.
const open = defineModel<boolean>('open', { required: true })

const store = useGameSessionStore()
const toast = useToastStore()
const { party } = useParty()
const players = computed(() => party.value.filter((p) => p.characterId !== null))

const present = ref<number[]>([])
const saving = ref(false)
const error = ref('')
watch(open, (isOpen) => {
  if (!isOpen) return
  error.value = ''
  const saved = store.session?.session_participants ?? []
  // Nobody written down (older sessions) counts as everybody, see useFighters.
  present.value = players.value.map((p) => p.characterId!).filter((id) => !saved.length || saved.includes(id))
}, { immediate: true })

async function save() {
  if (saving.value) return
  // An empty list means "not written down", so the page would show everybody as present again.
  if (!present.value.length) {
    error.value = 'Somebody has to be there.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    await store.update({ participants: present.value })
    toast.success('Players saved', `${present.value.length} of ${players.value.length} at the table.`)
    open.value = false
  } catch (e) {
    error.value = parseApiError(e).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <TavernDialog v-model:open="open" title="Players" size="md">
    <form class="grid gap-4" novalidate @submit.prevent="save">
      <p v-if="!players.length" class="text-sm">No characters in this party yet.</p>
      <CharactersPresent v-else v-model="present" grid :players="players" role="group" aria-label="Characters present" />
      <p v-if="error" class="tome-error" role="alert">{{ error }}</p>
      <div class="flex items-center justify-between gap-3">
        <span class="text-sm text-[#cdb994]" aria-live="polite">{{ present.length }} of {{ players.length }}</span>
        <ArcaneButton type="submit" size="sm" icon="quill-ink" :loading="saving" :label="saving ? 'Saving…' : 'Save'" :disabled="saving || !players.length" />
      </div>
    </form>
  </TavernDialog>
</template>
