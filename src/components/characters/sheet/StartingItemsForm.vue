<script setup lang="ts">
import { computed, ref } from 'vue'
import StartingItemsPicker from '@/components/characters/StartingItemsPicker.vue'
import FormActions from './FormActions.vue'
import { chooseStartingEquipment } from '@/api/characters'
import { useSheetEditor } from '@/composables/useSheetEditor'
import { startingAnswers, type StartingDraft } from '@/lib/startingEquipment'
import type { CharacterSheet } from '@/types/character'

// Starting items for a character that was made without choosing any. Works once.
const props = defineProps<{ character: CharacterSheet }>()
const emit = defineEmits<{ done: [] }>()

const { saving, errors, message, save } = useSheetEditor()
const drafts = ref<StartingDraft[]>([])
const unfinished = ref(false)

const problem = computed(() =>
    unfinished.value ? 'Finish every choice first.' : Object.values(errors.value)[0]?.[0] ?? message.value)

async function submit() {
    const answers = startingAnswers(drafts.value)
    unfinished.value = !answers.length
    if (unfinished.value) return
    if (await save(() => chooseStartingEquipment(props.character.id, answers), 'Items packed')) emit('done')
}
</script>

<template>
    <form novalidate aria-label="Choose starting items" @submit.prevent="submit">
        <StartingItemsPicker
            v-model="drafts" :class-id="character.character_class.id" :race-id="character.race.id"
            :subclass-id="character.subclass?.id ?? null"
        />
        <FormActions label="Take Items" :saving="saving" :message="problem" @cancel="emit('done')" />
    </form>
</template>
