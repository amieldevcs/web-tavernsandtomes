<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconImage from '~icons/material-symbols/Image'
import IconClose from '~icons/material-symbols/Close'
import IconUpload from '~icons/material-symbols/Upload'
import type { CharacterForm, StepErrors } from './types'

// Profile step: two optional pictures, picked with the button, by clicking the box, or by
// dragging a file onto the box. Nothing is uploaded here: the chosen File objects stay in
// the form and go up with "Create Character", in the same request as everything else.
// The character sheet reuses this to replace pictures: `current` holds the saved ones (URLs),
// shown until a new file is picked.
type ImageField = 'character_image' | 'profile_picture'
const form = defineModel<Pick<CharacterForm, ImageField>>({ required: true })
defineProps<{ errors: StepErrors; current?: Record<ImageField, string | null> }>()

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
    if (file) accept(key, file)
}

// Shared by picking and dropping: the same checks either way.
function accept(key: ImageField, file: File) {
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

// ---- drag & drop (native HTML5 events) ----------------------------------------------------
// Which box a file is being dragged over, for the highlight. dragenter/dragleave also fire
// when the pointer crosses the preview <img> INSIDE the box, so a counter per box tells a
// real "left the box" (back to 0) from moving between its children.
const dragOver = ref<ImageField | null>(null)
const dragDepth: Partial<Record<ImageField, number>> = {}

// Only react to files (not text or links dragged from the page).
function hasFiles(e: DragEvent) {
    return !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')
}

function onDragEnter(key: ImageField, e: DragEvent) {
    if (!hasFiles(e)) return
    dragDepth[key] = (dragDepth[key] ?? 0) + 1
    dragOver.value = key
}
function onDragOver(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault() // required, or the browser refuses the drop
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
}
function onDragLeave(key: ImageField) {
    dragDepth[key] = Math.max(0, (dragDepth[key] ?? 1) - 1)
    if (dragDepth[key] === 0 && dragOver.value === key) dragOver.value = null
}
function onDrop(key: ImageField, e: DragEvent) {
    dragDepth[key] = 0
    dragOver.value = null
    const file = e.dataTransfer?.files?.[0]
    if (file) accept(key, file)
}

// A file dropped OUTSIDE the boxes would make the browser open the image and leave the page,
// losing the whole half-filled form. While this step is shown, swallow those stray drops.
function blockStrayDrop(e: DragEvent) {
    if (hasFiles(e)) e.preventDefault()
}
onMounted(() => {
    window.addEventListener('dragover', blockStrayDrop)
    window.addEventListener('drop', blockStrayDrop)
})
onBeforeUnmount(() => {
    window.removeEventListener('dragover', blockStrayDrop)
    window.removeEventListener('drop', blockStrayDrop)
})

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

        <!-- Preview + drop zone: tall rectangle for the character image, circle for the
             profile picture. Drop a file on it, or click / press Enter to open the picker. -->
        <div
            role="button"
            tabindex="0"
            :aria-label="`${f.title}: drop an image here or press Enter to choose one`"
            class="relative grid cursor-pointer place-items-center overflow-hidden border-2 border-dashed transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
            :class="[
                f.key === 'profile_picture' ? 'size-36 rounded-full' : 'aspect-[3/4] w-48 rounded-lg',
                dragOver === f.key
                    ? 'scale-[1.03] border-gold bg-gold/20 shadow-[0_0_18px_var(--color-gold)]'
                    : 'border-paper-edge bg-cream/50 hover:border-gold',
            ]"
            @click="inputs[f.key]?.click()"
            @keydown.enter.prevent="inputs[f.key]?.click()"
            @keydown.space.prevent="inputs[f.key]?.click()"
            @dragenter="onDragEnter(f.key, $event)"
            @dragover="onDragOver"
            @dragleave="onDragLeave(f.key)"
            @drop.prevent="onDrop(f.key, $event)"
        >
            <img
                v-if="previews[f.key] ?? current?.[f.key]"
                :src="previews[f.key] ?? current?.[f.key] ?? undefined"
                :alt="`${f.title} preview`"
                class="pointer-events-none size-full object-cover"
            />
            <span v-else class="pointer-events-none flex flex-col items-center gap-1 px-3 text-xs text-almond">
                <IconUpload class="size-7" />
                Drag an image here<br />or click to choose
            </span>

            <!-- While dragging over a box that already has a picture: say it will be replaced. -->
            <span
                v-if="dragOver === f.key && (previews[f.key] ?? current?.[f.key])"
                class="pointer-events-none absolute inset-0 grid place-items-center bg-ink/60 px-3 font-tavern text-sm font-bold text-cream"
            >
                Drop to replace
            </span>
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
                :label="form[f.key] || current?.[f.key] ? 'Change' : 'Choose Image'"
                intent="secondary" tone="cyan"
                iconType="material"
                :icon="IconImage"
                @click="inputs[f.key]?.click()"
            />
            <GlyphButton
                v-if="form[f.key]"
                type="button"
                size="sm"
                :label="current?.[f.key] ? 'Undo' : 'Remove'"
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
