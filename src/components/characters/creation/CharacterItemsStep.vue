<script setup lang="ts">
import StartingItemsPicker from '@/components/characters/StartingItemsPicker.vue'
import type { CharacterForm, StepErrors } from './types'

// Starting items step. Optional: the Equipment page offers the same choices to a character
// without items.
const form = defineModel<CharacterForm>({ required: true })
defineProps<{ errors: StepErrors }>()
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
        <p v-if="errors.starting_equipment" class="mt-4 text-sm text-red" role="alert">{{ errors.starting_equipment[0] }}</p>
    </template>
</template>
