<script setup lang="ts">
import { ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconAdd from '~icons/material-symbols/Add'
import type { SessionNamedThing } from '@/types/session'

// A titled list of names with "add by name" and "remove". Used for NPCs met and in-game
// locations, which work the same way on the API.
defineProps<{
  title: string
  items: SessionNamedThing[]
  canWrite: boolean
  placeholder: string
  emptyText: string
}>()
const emit = defineEmits<{ add: [name: string, done: (error?: string) => void]; remove: [id: string] }>()

const name = ref('')
const busy = ref(false)
const error = ref('')

function submit() {
  const value = name.value.trim()
  if (!value || busy.value) return
  busy.value = true
  error.value = ''
  // The parent does the API call and tells us how it went through done().
  emit('add', value, (message) => {
    busy.value = false
    if (message) error.value = message
    else name.value = ''
  })
}
</script>

<template>
  <div>
    <h3 class="mb-1 font-tavern text-lg font-bold text-crimson">{{ title }}</h3>
    <p v-if="items.length === 0" class="text-sm text-stone">{{ emptyText }}</p>
    <ul v-else class="mb-2 flex flex-wrap gap-1.5">
      <li
        v-for="item in items"
        :key="item.id"
        class="flex items-center gap-1 rounded-full border border-gold bg-parchment/80 px-2.5 py-0.5 text-sm text-leather"
      >
        {{ item.name }}
        <button
          v-if="canWrite"
          type="button"
          class="ms-1 text-almond hover:text-red"
          :aria-label="`Remove ${item.name}`"
          @click="emit('remove', item.id)"
        >
          ×
        </button>
      </li>
    </ul>
    <form v-if="canWrite" class="flex gap-1" @submit.prevent="submit">
      <input
        v-model="name"
        maxlength="150"
        :placeholder="placeholder"
        :aria-label="placeholder"
        class="min-w-0 flex-1 rounded border border-gold bg-parchment/80 p-1 text-sm text-ink"
      />
      <GlyphButton type="submit" size="sm" :disabled="busy" :loading="busy" label="Add" intent="success" iconType="material" :icon="IconAdd" />
    </form>
    <p v-if="error" class="mt-1 text-xs text-red" role="alert">{{ error }}</p>
  </div>
</template>
