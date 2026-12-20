<script setup lang="ts">
import { computed } from 'vue'
import {
    ABILITIES, SKILLS, abilityModifier, checkBonus, formatModifier, type ProficiencyLevel,
} from '@/lib/abilities'
import type { AbilityKey, SkillKey } from '@/types/character'
import type { CharacterForm, StepErrors } from './types'

// Step 2: one block per ability, like a paper sheet: the score card on the left
// (gold frame, big modifier, editable score), and on the right that ability's saving
// throw followed by the skills that use it, each with a None / Proficient / Expert choice.
const form = defineModel<CharacterForm>({ required: true })
const props = defineProps<{ errors: StepErrors }>()

// Readable on parchment, one hue per ability so the eye finds a block quickly.
const ABILITY_COLORS: Record<AbilityKey, string> = {
    str: '#B83A2C',
    dex: '#3E7B2C',
    con: '#A57202',
    int: '#2D5FA6',
    wis: '#6E4A9E',
    cha: '#A3456F',
}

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

const bonus = computed(() => (Number.isFinite(form.value.proficiency_bonus) ? form.value.proficiency_bonus : 0))

// ---- Proficiency levels ----------------------------------------------------------------
// The API stores plain lists (saving_throw_proficiencies, skill_proficiencies,
// skill_expertise). The dropdowns speak in levels, so these translate both ways.
// Expert = in BOTH lists (proficiencies + expertise), which is what the API expects.

function saveLevel(key: AbilityKey): ProficiencyLevel {
    if (form.value.saving_throw_expertise.includes(key)) return 'expert'
    return form.value.saving_throw_proficiencies.includes(key) ? 'proficient' : 'none'
}

function setSaveLevel(key: AbilityKey, level: ProficiencyLevel) {
    const proficient = form.value.saving_throw_proficiencies.filter((k) => k !== key)
    const expert = form.value.saving_throw_expertise.filter((k) => k !== key)
    form.value.saving_throw_proficiencies = level === 'none' ? proficient : [...proficient, key]
    form.value.saving_throw_expertise = level === 'expert' ? [...expert, key] : expert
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
</script>

<template>
<div class="flex flex-col gap-5">
    <!-- Proficiency bonus: used by every ticked row below -->
    <div class="flex flex-wrap items-end gap-3">
        <div>
            <label for="proficiency_bonus" class="block font-tavern text-lg font-bold text-almond">Proficiency Bonus</label>
            <p class="text-xs text-stone">+2 at levels 1–4. Proficient adds it once, Expert twice.</p>
        </div>
        <input
            id="proficiency_bonus"
            v-model.number="form.proficiency_bonus"
            type="number" min="2" max="6" step="1" inputmode="numeric"
            class="w-16 border-0 border-b-2 bg-transparent text-center text-xl font-bold focus:border-gold focus:outline-none focus:ring-0"
            :class="errors.proficiency_bonus ? 'border-red' : 'border-stone'"
        />
        <p v-if="errors.proficiency_bonus" class="text-sm text-red" role="alert">{{ errors.proficiency_bonus[0] }}</p>
    </div>

    <!-- One block per ability -->
    <div class="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-2">
        <section
            v-for="a in groups"
            :key="a.key"
            class="flex items-start gap-4"
            :aria-labelledby="`ability-${a.key}`"
        >
            <!-- Score card: the gold frame is drawn on top of it by .ability-frame::after -->
            <div class="w-28 shrink-0">
            <div class="ability-frame flex aspect-square flex-col items-center justify-center p-3">
                <span :id="`ability-${a.key}`" class="font-tavern text-sm font-bold uppercase tracking-wider" :style="{ color: a.color }" :title="a.label">
                    {{ a.key }}
                </span>
                <!-- The score (what you type) is the big number; the modifier is worked out below it. -->
                <label :for="`score-${a.key}`" class="sr-only">{{ a.label }} score</label>
                <input
                    :id="`score-${a.key}`"
                    v-model.number="form[a.column]"
                    type="number" min="1" max="30" step="1" inputmode="numeric"
                    class="w-16 border-0 border-b bg-transparent p-0 text-center font-tavern text-3xl leading-tight text-ink focus:border-gold focus:outline-none focus:ring-0"
                    :class="errors[a.column] ? 'border-red' : 'border-stone/50'"
                />
                <span class="mt-0.5 text-sm font-bold italic text-stone" :title="`${a.label} modifier`">
                    {{ formatModifier(abilityModifier(scoreOf[a.key])) }}
                </span>
            </div>
            <!-- Below the card, not inside: the card is a fixed square so the frame isn't distorted. -->
            <p v-if="errors[a.column]" class="mt-1 text-center text-xs text-red" role="alert">{{ errors[a.column]?.[0] }}</p>
            </div>

            <!-- Saving throw + skills of this ability (no frame: only the score card has one) -->
            <ul class="min-w-0 flex-1 divide-y divide-paper-edge/30 text-sm">
                <li>
                    <div class="flex items-center gap-2 py-1">
                        <label :for="`save-${a.key}`" class="flex-1 font-tavern font-bold" :style="{ color: a.color }">Saving Throw</label>
                        <span class="w-8 text-right font-bold text-ink">
                            {{ formatModifier(checkBonus(scoreOf[a.key], saveLevel(a.key), bonus)) }}
                        </span>
                        <select
                            :id="`save-${a.key}`"
                            :value="saveLevel(a.key)"
                            :class="selectClass"
                            :aria-label="`${a.label} saving throw proficiency`"
                            @change="setSaveLevel(a.key, levelOf($event))"
                        >
                            <option value="none">—</option>
                            <option value="proficient">Proficient</option>
                            <option value="expert">Expert</option>
                        </select>
                    </div>
                </li>
                <li v-for="s in a.skills" :key="s.key">
                    <div class="flex items-center gap-2 py-1">
                        <label :for="`skill-${s.key}`" class="flex-1" :style="{ color: a.color }">{{ s.label }}</label>
                        <span class="w-8 text-right font-bold text-ink">
                            {{ formatModifier(checkBonus(scoreOf[a.key], skillLevel(s.key), bonus)) }}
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
        </section>
    </div>

    <p v-if="listError('saving_throw_proficiencies')" class="text-sm text-red" role="alert">
        {{ listError('saving_throw_proficiencies') }}
    </p>
    <p v-if="listError('saving_throw_expertise')" class="text-sm text-red" role="alert">
        {{ listError('saving_throw_expertise') }}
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
</style>
