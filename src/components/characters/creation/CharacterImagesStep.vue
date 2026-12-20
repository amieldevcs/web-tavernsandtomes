<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconImage from '~icons/material-symbols/Image'
import IconClose from '~icons/material-symbols/Close'
import type { CharacterForm, StepErrors } from './types'

// Step 5: two optional pictures. Nothing is uploaded here: the chosen File objects stay in
// the form and go up with "Create Character", in the same request as everything else.
const form = defineModel<CharacterForm>({ required: true })
defineProps<{ errors: StepErrors }>()

type ImageField = 'character_image' | 'profile_picture'

// Same limits as the API (StoreCharacterRequest), checked here too so a wrong file is
// refused the moment it's picked instead of after pressing Create.
const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_BYTES = 5 * 1024 * 1024

const fields: { key: ImageField; title: string; hint: string }[] = [
    { key: 'character_image', title: 'Character Image', hint: 'Full-body art. Portrait (3:4) works best.' },
    { key: 'profile_picture', title: 'Profile Picture', hint: 'Shown small and round. Square works best.' },
]

// One hidden <input type="file"> per field; the visible button opens it.
const inputs = ref<Partial<Record<ImageField, HTMLInputElement | null>>>({})
const pickError = ref<Partial<Record<ImageField, string>>>({})

// Preview URLs. createObjectURL makes a temporary local URL for the File (no upload).
// Each one holds the file in memory until revoked, so we revoke the old URL whenever the
// file changes and all of them when this step is left.
const previews = ref<Partial<Record<ImageField, string>>>({})

watch(
    () => [form.value.character_image, form.value.profile_picture] as const,
    ([image, picture]) => {
        setPreview('character_image', image)
        setPreview('profile_picture', picture)
    },
    { immediate: true },
)

function setPreview(key: ImageField, file: File | null) {
    const old = previews.value[key]
    if (old) URL.revokeObjectURL(old)
    previews.value[key] = file ? URL.createObjectURL(file) : undefined
}

onBeforeUnmount(() => Object.values(previews.value).forEach((url) => url && URL.revokeObjectURL(url)))

function onPick(key: ImageField, event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = '' // so picking the same file again still fires "change"
    if (!file) return

    if (!ACCEPT.split(',').includes(file.type)) {
        pickError.value[key] = 'Use a JPG, PNG or WebP image.'
        return
    }
    if (file.size > MAX_BYTES) {
        pickError.value[key] = 'That image is over 5 MB.'
        return
    }
    pickError.value[key] = undefined
    form.value[key] = file
}

function remove(key: ImageField) {
    pickError.value[key] = undefined
    form.value[key] = null
}
</script>

<template>
<div class="grid grid-cols-1 gap-8 md:grid-cols-2">
    <section v-for="f in fields" :key="f.key" class="flex flex-col items-center gap-3 text-center">
        <div>
            <h4 class="font-tavern text-lg font-bold text-almond">{{ f.title }}</h4>
            <p class="text-xs text-stone">{{ f.hint }} JPG, PNG or WebP, up to 5 MB. Optional.</p>
        </div>

        <!-- Preview: tall rectangle for the character image, circle for the profile picture -->
        <div
            class="grid place-items-center overflow-hidden border-2 border-dashed border-paper-edge bg-cream/50"
            :class="f.key === 'profile_picture' ? 'size-36 rounded-full' : 'aspect-[3/4] w-48 rounded-lg'"
        >
            <img
                v-if="previews[f.key]"
                :src="previews[f.key]"
                :alt="`${f.title} preview`"
                class="size-full object-cover"
            />
            <span v-else class="px-3 text-xs text-stone">No image yet</span>
        </div>

        <p v-if="form[f.key]" class="max-w-full truncate text-xs text-stone">{{ form[f.key]?.name }}</p>

        <input
            :ref="(el) => (inputs[f.key] = el as HTMLInputElement | null)"
            type="file"
            :accept="ACCEPT"
            class="sr-only"
            tabindex="-1"
            :aria-label="`${f.title} file`"
            @change="onPick(f.key, $event)"
        />

        <div class="flex gap-2">
            <GlyphButton
                type="button"
                size="sm"
                :label="form[f.key] ? 'Change' : 'Choose Image'"
                intent="secondary" tone="cyan"
                iconType="material"
                :icon="IconImage"
                @click="inputs[f.key]?.click()"
            />
            <GlyphButton
                v-if="form[f.key]"
                type="button"
                size="sm"
                label="Remove"
                intent="danger"
                iconType="material"
                :icon="IconClose"
                @click="remove(f.key)"
            />
        </div>

        <p v-if="pickError[f.key] || errors[f.key]" class="text-sm text-red" role="alert">
            {{ pickError[f.key] ?? errors[f.key]?.[0] }}
        </p>
    </section>
</div>
</template>
