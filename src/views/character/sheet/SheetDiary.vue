<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import PageActions from '@/components/common/PageActions.vue'
import DiaryPage from '@/components/characters/sheet/DiaryPage.vue'
import NoteForm from '@/components/characters/sheet/NoteForm.vue'
import NoteRibbon from '@/components/characters/sheet/NoteRibbon.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import { deleteNote, fetchNotes } from '@/api/characters'
import { parseApiError } from '@/lib/error'
import { formatDate } from '@/lib/format'
import { NOTE_COLORS, ribbon, sortNotes } from '@/lib/notes'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import { reveal } from '@/lib/reveal'
import type { PageAction } from '@/types/pageAction'
import type { CharacterNote, CharacterSheet, NoteColor } from '@/types/character'

// Section 6: the player's private diary. All entries are loaded at once and filtered here, so
// picking a ribbon is instant.
const props = defineProps<{ character: CharacterSheet }>()
const toast = useToastStore()

const notes = ref<CharacterNote[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
    loading.value = true
    error.value = ''
    try {
        notes.value = await fetchNotes(props.character.id)
    } catch (e) {
        error.value = parseApiError(e).message
    } finally {
        loading.value = false
    }
}
load()

// ---- Filter ------------------------------------------------------------------------------
const filter = ref<NoteColor | null>(null) // null = all entries
// Only colours in use get a filter button, so a button never leads to an empty list.
const filters = computed(() =>
    NOTE_COLORS.map((c) => ({ ...c, count: notes.value.filter((n) => n.color === c.key).length })).filter((c) => c.count > 0),
)
const shown = computed(() => (filter.value ? notes.value.filter((n) => n.color === filter.value) : notes.value))

// ---- Writing -----------------------------------------------------------------------------
// One form at a time: 'new', the id of the entry being edited, or null.
const editing = ref<string | null>(null)

// The round button on phones. Not over an open form.
const isPhone = useIsPhone()
const heading = ref<InstanceType<typeof SheetHeading> | null>(null)
const actions = computed<PageAction[]>(() => (editing.value ? [] : [
    { label: 'New Entry', icon: 'quill-ink', intent: 'success', onClick: () => { editing.value = 'new'; reveal(heading.value) } },
]))

function onSaved(note: CharacterNote) {
    const isNew = editing.value === 'new'
    notes.value = sortNotes(isNew ? [note, ...notes.value] : notes.value.map((n) => (n.id === note.id ? note : n)))
    editing.value = null
    // Don't let the filter hide what was just written.
    if (filter.value && note.color !== filter.value) filter.value = null
    toast.success(isNew ? 'Entry added' : 'Entry saved', note.title)
}

const confirm = useConfirmStore()
async function remove(note: CharacterNote) {
    if (!(await confirm.ask({ title: 'Delete entry', confirmLabel: 'Delete', message: `Delete the entry "${note.title}"? This cannot be undone.` }))) return
    try {
        await deleteNote(props.character.id, note.id)
        notes.value = notes.value.filter((n) => n.id !== note.id)
        if (filter.value && !notes.value.some((n) => n.color === filter.value)) filter.value = null
        toast.success('Entry deleted', note.title)
    } catch (e) {
        toast.error('Could not delete the entry', parseApiError(e).message)
    }
}
</script>

<template>
    <PageActions v-if="isPhone" :actions="actions" />
    <SheetHeading ref="heading" title="Diary" :eyebrow="`From the hand of ${character.character_name}`" />

    <p v-if="loading" class="text-center text-sm text-almond" role="status">Turning the pages…</p>

    <div v-else-if="error" class="text-center" role="alert">
        <p class="mb-3 text-sm text-leather">{{ error }}</p>
        <GlyphButton label="Try Again" size="sm" intent="secondary" @click="load" />
    </div>

    <template v-else>
        <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Filter entries by ribbon" class="flex flex-wrap items-center gap-2">
                <template v-if="filters.length">
                    <button type="button" class="filter px-3 text-sm text-leather" :class="{ 'is-on': !filter }" :aria-pressed="!filter" @click="filter = null">
                        All ({{ notes.length }})
                    </button>
                    <button
                        v-for="f in filters" :key="f.key" type="button" class="filter" :class="{ 'is-on': filter === f.key }"
                        :aria-pressed="filter === f.key" @click="filter = filter === f.key ? null : f.key"
                    >
                        <NoteRibbon :hex="f.hex" :label="`${f.label} (${f.count})`" />
                    </button>
                </template>
            </div>
            <GlyphButton v-if="editing !== 'new'" label="New Entry" size="sm" intent="success" icon="quill-ink" phoneIcon @click="editing = 'new'" />
        </div>

        <NoteForm v-if="editing === 'new'" :character-id="character.id" class="mb-8" @saved="onSaved" @cancel="editing = null" />

        <p v-if="!notes.length && editing !== 'new'" class="py-8 text-center text-almond">
            The first page is blank. Add an entry to begin your story.
        </p>

        <ul class="grid gap-8">
            <li v-for="n in shown" :key="n.id">
                <NoteForm v-if="editing === n.id" :character-id="character.id" :note="n" @saved="onSaved" @cancel="editing = null" />
                <DiaryPage v-else>
                    <template v-if="n.color" #ribbon>
                        <NoteRibbon v-bind="ribbon(n.color)" />
                    </template>
                    <article>
                        <p class="h-[28px] font-cursive text-3xl leading-[28px] text-maroon">
                            <time :datetime="n.entry_date">{{ formatDate(n.entry_date) }}</time>
                        </p>
                        <h3 class="pe-16 pt-[28px] font-tavern text-2xl leading-[28px] font-bold break-words text-leather">{{ n.title }}</h3>
                        <p v-if="n.body" class="text-[15px] leading-[28px] break-words whitespace-pre-line text-ink">{{ n.body }}</p>
                        <div class="flex h-[28px] items-end justify-end gap-4 text-sm leading-none">
                            <button type="button" class="p-1 text-almond underline hover:text-leather" :aria-label="`Edit ${n.title}`" @click="editing = n.id">Edit</button>
                            <button type="button" class="p-1 text-maroon underline hover:text-leather" :aria-label="`Delete ${n.title}`" @click="remove(n)">Delete</button>
                        </div>
                    </article>
                </DiaryPage>
            </li>
        </ul>
    </template>
</template>

<style scoped>
.filter {
    display: inline-flex;
    align-items: center;
    min-height: 38px;
    padding-block: 3px;
    border: 2px solid transparent;
}
.filter:not(.px-3) {
    padding-inline: 3px;
}
.filter:hover {
    border-color: var(--color-paper-edge);
}
.filter.is-on {
    border-color: var(--color-leather);
}
.filter:focus-visible {
    outline: 2px solid var(--color-gold);
    outline-offset: 2px;
}
</style>
