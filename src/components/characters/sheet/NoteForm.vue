<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import DiaryPage from './DiaryPage.vue'
import NoteRibbon from './NoteRibbon.vue'
import { createNote, updateNote } from '@/api/characters'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { formatDate } from '@/lib/format'
import { NOTE_COLORS, ribbon, today } from '@/lib/notes'
import type { CharacterNote, NoteColor } from '@/types/character'

// Writes a new entry, or edits `note` when given. A new entry is dated today; editing keeps
// the original date.
const props = defineProps<{ characterId: number; note?: CharacterNote }>()
const emit = defineEmits<{ saved: [note: CharacterNote]; cancel: [] }>()

const form = reactive({
    title: props.note?.title ?? '',
    body: props.note?.body ?? '',
    color: props.note?.color ?? (null as NoteColor | null),
    entry_date: props.note?.entry_date ?? today(),
})
const errors = ref<FieldErrors>({})
const message = ref('')
const saving = ref(false)

const titleInput = ref<HTMLInputElement | null>(null)
onMounted(() => titleInput.value?.focus())

async function save() {
    if (saving.value) return
    const title = form.title.trim()
    if (!title) {
        errors.value = { title: ['Give this entry a title.'] }
        titleInput.value?.focus()
        return
    }
    saving.value = true
    errors.value = {}
    message.value = ''
    const payload = { ...form, title, body: form.body.trim() || null }
    try {
        emit('saved', props.note
            ? await updateNote(props.characterId, props.note.id, payload)
            : await createNote(props.characterId, payload))
    } catch (e) {
        const parsed = parseApiError(e)
        errors.value = parsed.fields
        message.value = parsed.message
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <DiaryPage>
        <template v-if="form.color" #ribbon>
            <NoteRibbon v-bind="ribbon(form.color)" />
        </template>

        <form novalidate :aria-label="note ? 'Edit diary entry' : 'New diary entry'" @submit.prevent="save">
            <p class="h-[28px] font-cursive text-3xl leading-[28px] text-maroon">{{ formatDate(form.entry_date) }}</p>

            <label for="note-title" class="sr-only">Title</label>
            <input
                id="note-title" ref="titleInput" v-model="form.title" type="text" maxlength="150" placeholder="Title of the entry"
                class="field h-[56px] pt-[20px] pe-16 font-tavern text-2xl font-bold text-leather"
                :aria-invalid="!!errors.title" aria-describedby="note-title-error"
            />
            <p v-if="errors.title" id="note-title-error" class="text-sm leading-[28px] text-maroon" role="alert">{{ errors.title[0] }}</p>

            <label for="note-body" class="sr-only">Notes</label>
            <textarea
                id="note-body" v-model="form.body" rows="7" maxlength="20000" placeholder="What happened today?"
                class="field block resize-y text-[15px] leading-[28px] text-ink"
            ></textarea>
            <p v-if="errors.body" class="text-sm leading-[28px] text-maroon" role="alert">{{ errors.body[0] }}</p>

            <fieldset class="mt-[28px]">
                <legend class="font-playfair font-bold text-leather">Ribbon</legend>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
                    <label class="choice text-sm text-leather">
                        <input v-model="form.color" type="radio" name="note-color" :value="null" class="sr-only" />
                        <span class="px-2 py-1">None</span>
                    </label>
                    <label v-for="c in NOTE_COLORS" :key="c.key" class="choice">
                        <input v-model="form.color" type="radio" name="note-color" :value="c.key" class="sr-only" />
                        <NoteRibbon :hex="c.hex" :label="c.label" />
                    </label>
                </div>
            </fieldset>

            <p v-if="message" class="mt-4 text-sm text-maroon" role="alert">{{ message }}</p>

            <div class="mt-5 flex flex-wrap items-center gap-4">
                <GlyphButton type="submit" class="save-entry" :loading="saving" :label="saving ? 'Saving…' : 'Save Entry'" intent="success" icon="quill-ink" :disabled="saving" />
                <button type="button" class="text-sm text-almond underline hover:text-leather" @click="emit('cancel')">Cancel</button>
            </div>
        </form>
    </DiaryPage>
</template>

<style scoped>
/* The main action of the page: larger than a normal GlyphButton (two classes to win over it). */
.save-entry.glyph-button {
    min-height: 56px;
    padding-inline: 24px 28px;
    font-size: 17px;
}

/* No box: the writing sits straight on the ruled lines. */
.field {
    width: 100%;
    padding-inline: 0;
    padding-bottom: 0;
    border: 0;
    background: transparent;
}
textarea.field {
    padding-top: 0;
}
.field:focus {
    outline: none;
    box-shadow: none;
    background: #ca901114;
}

.choice {
    padding: 3px;
    border: 2px solid transparent;
    cursor: pointer;
}
.choice:hover {
    border-color: var(--color-paper-edge);
}
.choice:has(:checked) {
    border-color: var(--color-leather);
}
.choice:has(:focus-visible) {
    outline: 2px solid var(--color-gold);
    outline-offset: 2px;
}
</style>
