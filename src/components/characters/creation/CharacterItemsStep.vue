<script setup lang="ts">
import { computed } from 'vue'
import StartingItemsPicker from '@/components/characters/StartingItemsPicker.vue'
import type { CharacterForm, StepErrors } from './types'

// Starting items step. Optional: the Equipment page offers the same choices to a character
// without items.
const form = defineModel<CharacterForm>({ required: true })
const props = defineProps<{ errors: StepErrors }>()

// The API names the exact spot (starting_equipment.0.packs...), so any key that starts with it.
const problem = computed(() =>
    Object.entries(props.errors).find(([key]) => key.startsWith('starting_equipment'))?.[1]?.[0])
</script>

<template>
    <p v-if="form.class_id === null" class="text-sm text-stone">Pick a class first: it decides what you start with.</p>
    <template v-else>
        <p class="mb-4 text-sm text-stone">
            You can also skip this and choose later on your character's Equipment page.
        </p>
        <StartingItemsPicker
            v-model="form.starting_equipment"
            :class-id="form.class_id" :race-id="form.race_id" :subclass-id="form.subclass_id"
        />
        <p v-if="problem" class="mt-4 text-sm text-red" role="alert">{{ problem }}</p>
    </template>
</template>
