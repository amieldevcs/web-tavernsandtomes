<script setup lang="ts">
import { computed, ref } from 'vue'
import {
    ABILITIES, ABILITY_COLORS, SKILLS, SCORE_MAX, SCORE_MIN, abilityModifier, checkBonus, formatModifier, type ProficiencyLevel,
    type AbilityColumn,
} from '@/lib/abilities'
import type { AbilitiesForm, AbilityKey, SkillKey } from '@/types/character'
import type { StepErrors } from './types'

// Skills/Abilities step: one block per ability, like a paper sheet: the score card on the left
// (gold frame, big modifier, editable score), and on the right that ability's saving
// throw followed by the skills that use it, each with a None / Proficient / Expert choice.
// The character sheet reuses it for editing, in one column and with a wider score range.
const form = defineModel<AbilitiesForm>({ required: true })
const props = withDefaults(defineProps<{
    errors: StepErrors
    // Worked out from the level by the parent; shown here, never edited.
    proficiencyBonus: number
    scoreMin?: number
    scoreMax?: number
    singleColumn?: boolean
}>(), { scoreMin: SCORE_MIN, scoreMax: SCORE_MAX })

// The skills of each ability, in the alphabetical order of SKILLS (CON has none).
const groups = computed(() =>
    ABILITIES.map((a) => ({
        ...a,
        color: ABILITY_COLORS[a.key],
        skills: SKILLS.filter((s) => s.ability === a.key),
    })),
)

// Score per ability key. A half-typed/empty input counts as 10 so bonuses never show NaN.
const scoreOf = computed(() => {
    const out = {} as Record<AbilityKey, number>
    for (const a of ABILITIES) {
        const v = form.value[a.column]
        out[a.key] = Number.isFinite(v) ? v : 10
    }
    return out
})


// ---- Proficiency levels ----------------------------------------------------------------
// The API stores plain lists (saving_throw_proficiencies, skill_proficiencies,
// skill_expertise). The dropdowns speak in levels, so these translate both ways.
// Expert = in BOTH lists (proficiencies + expertise), which is what the API expects.
// Saving throws are only proficient or not: 5e has no expertise in saves.

function saveLevel(key: AbilityKey): ProficiencyLevel {
    return form.value.saving_throw_proficiencies.includes(key) ? 'proficient' : 'none'
}

function setSaveLevel(key: AbilityKey, level: ProficiencyLevel) {
    const proficient = form.value.saving_throw_proficiencies.filter((k) => k !== key)
    form.value.saving_throw_proficiencies = level === 'none' ? proficient : [...proficient, key]
}

function skillLevel(key: SkillKey): ProficiencyLevel {
    if (form.value.skill_expertise.includes(key)) return 'expert'
    return form.value.skill_proficiencies.includes(key) ? 'proficient' : 'none'
}

function setSkillLevel(key: SkillKey, level: ProficiencyLevel) {
    const proficient = form.value.skill_proficiencies.filter((k) => k !== key)
    const expert = form.value.skill_expertise.filter((k) => k !== key)
    form.value.skill_proficiencies = level === 'none' ? proficient : [...proficient, key]
    form.value.skill_expertise = level === 'expert' ? [...expert, key] : expert
}

// A <select>'s value is a plain string; the options below only ever hold levels.
function levelOf(event: Event): ProficiencyLevel {
    return (event.target as HTMLSelectElement).value as ProficiencyLevel
}

const selectClass =
    'w-28 shrink-0 rounded border border-paper-edge/60 bg-cream/60 px-1 py-0.5 text-xs text-ink focus:border-gold focus:outline-none focus:ring-0'

// The API reports list errors per item (skill_proficiencies.1), so check by prefix.
function listError(field: string): string | undefined {
    const key = Object.keys(props.errors).find((k) => k === field || k.startsWith(`${field}.`))
    return key ? props.errors[key]?.[0] : undefined
}

// ---- Typing a score -----------------------------------------------------------------------
// Focusing a score empties the box so you can type straight away (no deleting the 10 first).
// Typing updates the form as you go, so the modifier follows. Leaving the box empty puts
// back the number it had before (10 unless you'd changed it); a number outside the limits is
// pulled to the nearest limit.
const editing = ref<AbilityColumn | null>(null) // the score being typed in
const draft = ref('') // what's in that box right now
let before = 0 // its value when it was focused

function shownScore(column: AbilityColumn): string | number {
    return editing.value === column ? draft.value : form.value[column]
}

function onScoreFocus(column: AbilityColumn) {
    editing.value = column
    before = form.value[column]
    draft.value = ''
}

function onScoreInput(column: AbilityColumn, e: Event) {
    draft.value = (e.target as HTMLInputElement).value
    const n = Number(draft.value)
    if (draft.value !== '' && Number.isInteger(n)) form.value[column] = n
}

function onScoreBlur(column: AbilityColumn) {
    if (draft.value === '' || !Number.isInteger(Number(draft.value))) {
        form.value[column] = before
    } else {
        form.value[column] = Math.min(props.scoreMax, Math.max(props.scoreMin, Number(draft.value)))
    }
    editing.value = null
}

// ---- Tab order for the six scores ---------------------------------------------------------
// In the page's natural order, Tab from STR's score would go to STR's saving throw and skills.
// Typing the six scores in one go is the common case, so Tab walks the scores first:
//   STR -> DEX -> CON -> INT -> WIS -> CHA -> STR's saving throw (then the dropdowns as usual).
// Shift+Tab walks back the same way. Done with key handlers instead of tabindex numbers,
// which would reorder Tab for the whole page.
function focusById(id: string) {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null
    el?.focus() // a score box empties itself on focus (onScoreFocus)
}

function onScoreTab(index: number, e: KeyboardEvent) {
    const first = groups.value[0]
    const target = e.shiftKey
        ? groups.value[index - 1] && `score-${groups.value[index - 1]!.key}` // STR + Shift = normal
        : groups.value[index + 1]
            ? `score-${groups.value[index + 1]!.key}`
            : first && `save-${first.key}` // after CHA: the proficiencies, from the top
    if (!target) return // let the browser handle it
    e.preventDefault()
    focusById(target)
}

// The way back: Shift+Tab on STR's saving throw returns to CHA's score.
function onFirstSaveShiftTab(e: KeyboardEvent) {
    const last = groups.value.at(-1)
    if (!e.shiftKey || !last) return
    e.preventDefault()
    focusById(`score-${last.key}`)
}
</script>

<template>
<div class="flex flex-col gap-5">
    <!-- Proficiency bonus: used by every ticked row below. Read-only: it follows the
         character's level (see proficiencyBonusForLevel), the player doesn't pick it. -->
    <div class="flex flex-wrap items-end gap-3">
        <div>
            <span id="proficiency_bonus_label" class="block font-tavern text-lg font-bold text-almond">Proficiency Bonus</span>
            <p class="text-xs text-almond">Set by level (+2 at level 1, up to +6 at 17). Proficient adds it once, Expert (skills only) twice.</p>
        </div>
        <output
            id="proficiency_bonus"
            aria-labelledby="proficiency_bonus_label"
            class="min-w-16 rounded-md border border-paper-edge bg-parchment px-3 py-1 text-center text-xl font-bold text-ink"
        >{{ formatModifier(proficiencyBonus) }}</output>
    </div>

    <!-- One block per ability -->
    <div class="grid grid-cols-1 gap-x-8 gap-y-4" :class="{ 'lg:grid-cols-2': !singleColumn }">
        <section
            v-for="(a, index) in groups"
            :key="a.key"
            class="@container"
            :aria-labelledby="`ability-${a.key}`"
        >
            <!-- @container: side by side only when the BLOCK is wide enough. The screen's width says
                 little here: on the character sheet this form sits in a narrow column. -->
            <div class="flex flex-col gap-2 @min-[350px]:flex-row @min-[350px]:items-start @min-[350px]:gap-4">
            <!-- Score card: the gold frame is drawn on top of it by .ability-frame::after -->
            <div class="mx-auto w-28 shrink-0 @min-[350px]:mx-0">
            <div class="ability-frame flex aspect-square flex-col items-center justify-center p-3">
                <span :id="`ability-${a.key}`" class="font-tavern text-sm font-bold uppercase tracking-wider -me-[0.05em]" :style="{ color: a.color }" :title="a.label">
                    {{ a.key }}
                </span>
                <!-- The score (what you type) is the big number; the modifier is worked out below it. -->
                <label :for="`score-${a.key}`" class="sr-only">{{ a.label }} score</label>
                <input
                    :id="`score-${a.key}`"
                    :value="shownScore(a.column)"
                    :placeholder="String(form[a.column])"
                    type="number" :min="scoreMin" :max="scoreMax" step="1" inputmode="numeric"
                    class="score-input w-16 border-0 border-b bg-transparent p-0 text-center font-tavern text-3xl leading-tight text-ink focus:border-gold focus:outline-none focus:ring-0"
                    :class="errors[a.column] ? 'border-red' : 'border-stone/50'"
                    @keydown.tab="onScoreTab(index, $event)"
                    @focus="onScoreFocus(a.column)"
                    @input="onScoreInput(a.column, $event)"
                    @blur="onScoreBlur(a.column)"
                />
                <span class="mt-0.5 text-sm font-bold italic" :style="{ color: a.color }" :title="`${a.label} modifier`">
                    {{ formatModifier(abilityModifier(scoreOf[a.key])) }}
                </span>
            </div>
            <!-- Below the card, not inside: the card is a fixed square so the frame isn't distorted. -->
            <p v-if="errors[a.column]" class="mt-1 text-center text-xs text-red" role="alert">{{ errors[a.column]?.[0] }}</p>
            </div>

            <!-- Saving throw + skills of this ability (no frame: only the score card has one) -->
            <ul class="w-full min-w-0 flex-1 divide-y divide-paper-edge/30 text-sm">
                <li>
                    <div class="flex items-center gap-2 py-1">
                        <label :for="`save-${a.key}`" class="flex-1 font-tavern font-bold" :style="{ color: a.color }">Saving Throw</label>
                        <span class="w-8 text-right font-bold text-ink">
                            {{ formatModifier(checkBonus(scoreOf[a.key], saveLevel(a.key), proficiencyBonus)) }}
                        </span>
                        <select
                            :id="`save-${a.key}`"
                            :value="saveLevel(a.key)"
                            :class="selectClass"
                            :aria-label="`${a.label} saving throw proficiency`"
                            @change="setSaveLevel(a.key, levelOf($event))"
                            @keydown.tab="index === 0 && onFirstSaveShiftTab($event)"
                        >
                            <option value="none">—</option>
                            <option value="proficient">Proficient</option>
                        </select>
                    </div>
                </li>
                <li v-for="s in a.skills" :key="s.key">
                    <div class="flex items-center gap-2 py-1">
                        <label :for="`skill-${s.key}`" class="flex-1" :style="{ color: a.color }">{{ s.label }}</label>
                        <span class="w-8 text-right font-bold text-ink">
                            {{ formatModifier(checkBonus(scoreOf[a.key], skillLevel(s.key), proficiencyBonus)) }}
                        </span>
                        <select
                            :id="`skill-${s.key}`"
                            :value="skillLevel(s.key)"
                            :class="selectClass"
                            :aria-label="`${s.label} proficiency`"
                            @change="setSkillLevel(s.key, levelOf($event))"
                        >
                            <option value="none">—</option>
                            <option value="proficient">Proficient</option>
                            <option value="expert">Expert</option>
                        </select>
                    </div>
                </li>
            </ul>
            </div>
        </section>
    </div>

    <p v-if="listError('saving_throw_proficiencies')" class="text-sm text-red" role="alert">
        {{ listError('saving_throw_proficiencies') }}
    </p>
    <p v-if="listError('skill_proficiencies')" class="text-sm text-red" role="alert">
        {{ listError('skill_proficiencies') }}
    </p>
    <p v-if="listError('skill_expertise')" class="text-sm text-red" role="alert">
        {{ listError('skill_expertise') }}
    </p>
</div>
</template>

<style scoped>
/*
 * The gold frame is an ::after layer laid over the whole card, so it looks like the card's
 * border while the card itself has none.
 * - position: relative on the card + inset: 0 on ::after = the layer covers the card exactly.
 * - background-size 100% 100% stretches the SVG to the card. The card is a square
 *   (aspect-square) like the SVG, so the corners keep their shape.
 * - pointer-events: none lets clicks pass through the layer to the score input below it.
 * Relative path (not @/): url() in CSS is resolved by Vite from this file's folder.
 */
.ability-frame {
    position: relative;
}

.ability-frame::after {
    content: '';
    position: absolute;
    inset: 0;
    background: url('../../../assets/app/ability-frame.svg') center / 100% 100% no-repeat;
    pointer-events: none;
}

/* The browser keeps room for up/down arrows on the right of a number input, which pushes the
   centered score to the left. Without them it's really centered; the arrow keys still work. */
.score-input {
    appearance: textfield;
}

.score-input::-webkit-inner-spin-button,
.score-input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
}
</style>
