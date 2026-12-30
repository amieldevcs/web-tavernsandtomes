<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPen } from '@fortawesome/free-solid-svg-icons'
import FormActions from './FormActions.vue'
import SheetPanel from './SheetPanel.vue'
import { updateCharacter } from '@/api/characters'
import { useSheetEditable, useSheetEditor } from '@/composables/useSheetEditor'
import type { CharacterSheet } from '@/types/character'

// The maximum hit points. Players roll and count hit points themselves; the sheet only keeps the
// maximum they ended up with, and refuses one their hit dice and constitution can't give.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const { saving, errors, message, save, clear } = useSheetEditor()

const editing = ref(false)
const draft = ref<number | ''>('') // '' when the box is empty (v-model on type="number")
const input = ref<HTMLInputElement>()
const pen = ref<HTMLButtonElement>()

const highest = computed(() => props.character.highest_hit_points)

// The browser reads half-typed text ("-") as empty, and empty means "use the average".
const unreadable = ref(false)
function typed() {
    unreadable.value = input.value?.validity.badInput ?? false
    clear()
}

const wrong = computed(() => {
    if (unreadable.value) return 'Enter a whole number from 1.'
    if (draft.value === '') return ''
    if (!Number.isInteger(draft.value) || draft.value < 1) return 'Enter a whole number from 1.'
    if (highest.value !== null && draft.value > highest.value) return `The highest possible is ${highest.value}.`
    return ''
})
const problem = computed(() => wrong.value || errors.value.max_hit_points?.[0] || '')

async function edit() {
    draft.value = props.character.max_hit_points ?? ''
    unreadable.value = false
    clear()
    editing.value = true
    await nextTick()
    input.value?.select()
}

async function close() {
    editing.value = false
    await nextTick()
    pen.value?.focus()
}

async function submit() {
    if (wrong.value) return
    // Empty = back to the standard average.
    const max_hit_points = draft.value === '' ? null : draft.value
    if (await save(() => updateCharacter(props.character.id, { max_hit_points }), 'Maximum hit points saved')) close()
}

// For the round button on phones (SheetAbilities.vue).
defineExpose({ edit, canEdit: computed(() => editable.value && highest.value !== null) })
</script>

<template>
    <SheetPanel title="Hit Points" icon="hearts">
        <form v-if="editing" novalidate aria-label="Maximum hit points" class="text-center" @submit.prevent="submit" @keydown.esc="close">
            <label for="max-hit-points" class="block font-playfair text-sm font-bold text-maroon">Maximum</label>
            <input
                id="max-hit-points" ref="input" v-model="draft" type="number" min="1" :max="highest ?? undefined" step="1" inputmode="numeric"
                class="w-28 border border-paper-edge bg-cream/60 px-2 py-1 text-center font-tavern text-3xl text-ink focus:border-gold focus:ring-0 focus:outline-none"
                :aria-invalid="!!problem" aria-describedby="max-hit-points-help max-hit-points-error" @input="typed"
            />
            <p id="max-hit-points-error" class="text-sm text-maroon" role="alert">{{ problem }}</p>
            <p id="max-hit-points-help" class="mt-1 text-xs text-almond">
                Highest possible: {{ highest ?? '—' }} (every hit die at its best roll plus CON). Leave empty for the average.
            </p>
            <FormActions label="Save Hit Points" :saving="saving" :message="problem ? '' : message" @cancel="close" />
        </form>

        <div v-else class="text-center">
            <p class="font-playfair text-sm font-bold text-maroon">Maximum</p>
            <p class="relative inline-block font-tavern text-4xl leading-tight text-ink">
                {{ character.max_hit_points ?? '—' }}
                <button
                    v-if="editable && highest !== null" ref="pen" type="button" aria-label="Change maximum hit points" title="Change maximum hit points"
                    class="absolute top-1/2 left-full ms-1 grid size-9 -translate-y-1/2 place-items-center text-sm text-maroon hover:text-leather focus-visible:outline-2 focus-visible:outline-gold"
                    @click="edit"
                ><FontAwesomeIcon :icon="faPen" /></button>
            </p>
        </div>
    </SheetPanel>
</template>
