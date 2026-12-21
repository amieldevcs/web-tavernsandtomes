<script setup lang="ts">
import { ref } from 'vue'
import CharacterImagesStep from '@/components/characters/creation/CharacterImagesStep.vue'
import FormActions from './FormActions.vue'
import { updatePictures } from '@/api/characters'
import { useSheetEditor } from '@/composables/useSheetEditor'
import { useCampaignStore } from '@/stores/campaign'
import type { CharacterSheet } from '@/types/character'

// Replaces the character image and / or the profile picture, with the same drop zones as in
// character creation. A picture that isn't touched stays as it is.
const props = defineProps<{ character: CharacterSheet }>()
const emit = defineEmits<{ done: [] }>()

const campaign = useCampaignStore()
const { saving, errors, message, save } = useSheetEditor()
const picked = ref<{ character_image: File | null; profile_picture: File | null }>({ character_image: null, profile_picture: null })

async function submit() {
    // Nothing picked: nothing to save.
    if (!picked.value.character_image && !picked.value.profile_picture) return emit('done')

    const saved = await save(async () => {
        const sheet = await updatePictures(props.character.id, picked.value)
        // The app's sidebar and top bar show the profile picture from the campaign.
        const mine = campaign.current?.my_character
        if (mine?.id === sheet.id) mine.profile_picture_url = sheet.profile_picture_url
        return sheet
    }, 'Pictures saved')
    if (saved) emit('done')
}
</script>

<template>
    <form novalidate aria-label="Change pictures" @submit.prevent="submit">
        <CharacterImagesStep
            v-model="picked" :errors="errors"
            :current="{ character_image: character.character_image_url, profile_picture: character.profile_picture_url }"
        />
        <FormActions label="Save Pictures" :saving="saving" :message="message" @cancel="emit('done')" />
    </form>
</template>
