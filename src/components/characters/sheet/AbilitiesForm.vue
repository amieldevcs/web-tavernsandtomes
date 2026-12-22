<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import CharacterSkillsStep from '@/components/characters/creation/CharacterSkillsStep.vue'
import FormActions from './FormActions.vue'
import { updateCharacter } from '@/api/characters'
import { useSheetEditor } from '@/composables/useSheetEditor'
import { ABILITIES, SHEET_SCORE_MAX, SHEET_SCORE_MIN } from '@/lib/abilities'
import type { FieldErrors } from '@/lib/error'
import type { AbilitiesForm, CharacterSheet } from '@/types/character'

// Edits the scores, saving throws and skills, with the same blocks as character creation.
const props = defineProps<{ character: CharacterSheet }>()
const emit = defineEmits<{ done: [] }>()

const { saving, errors, message, save } = useSheetEditor()

const c = props.character
const form = reactive<AbilitiesForm>({
    strength: c.abilities.str,
    dexterity: c.abilities.dex,
    constitution: c.abilities.con,
    intelligence: c.abilities.int,
    wisdom: c.abilities.wis,
    charisma: c.abilities.cha,
    // Copies: the form must not edit the sheet's own lists before it's saved.
    saving_throw_proficiencies: [...c.saving_throw_proficiencies],
    saving_throw_expertise: [], // 5e has none; saving clears any stored earlier (the API wants the key)
    skill_proficiencies: [...c.skill_proficiencies],
    skill_expertise: [...c.skill_expertise],
})

// Enter while typing a score submits before the box has corrected itself, so check here too.
const outOfRange = ref<FieldErrors>({})
watch(form, () => (outOfRange.value = {})) // gone as soon as something is corrected

const allErrors = computed(() => ({ ...errors.value, ...outOfRange.value }))

async function submit() {
    outOfRange.value = Object.fromEntries(
        ABILITIES.filter((a) => form[a.column] < SHEET_SCORE_MIN || form[a.column] > SHEET_SCORE_MAX)
            .map((a) => [a.column, [`${SHEET_SCORE_MIN} to ${SHEET_SCORE_MAX}.`]]),
    )
    if (Object.keys(outOfRange.value).length) return
    if (await save(() => updateCharacter(c.id, { ...form }), 'Abilities & skills saved')) emit('done')
}
</script>

<template>
    <form novalidate aria-label="Edit abilities and skills" @submit.prevent="submit">
        <CharacterSkillsStep
            v-model="form" :errors="allErrors" :proficiency-bonus="character.proficiency_bonus"
            :score-min="SHEET_SCORE_MIN" :score-max="SHEET_SCORE_MAX" single-column
        />
        <FormActions label="Save Abilities" :saving="saving" :message="message" @cancel="emit('done')" />
    </form>
</template>
