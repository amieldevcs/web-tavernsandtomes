<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Panel from '@/components/elements/Panel.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import Separator from '@/components/elements/Separator.vue'
import Buttons from '@/components/common/Buttons.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconArrowForward from '~icons/material-symbols/ArrowForward'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'
import CharacterBasicsStep from '@/components/characters/creation/CharacterBasicsStep.vue'
import CharacterSkillsStep from '@/components/characters/creation/CharacterSkillsStep.vue'
import CharacterImagesStep from '@/components/characters/creation/CharacterImagesStep.vue'
import type { CharacterForm } from '@/components/characters/creation/types'
import { createCharacter } from '@/api/characters'
import { ABILITIES } from '@/lib/abilities'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import characterImage from '@/assets/icons/d20-gold.png'

// Character creation as a step form. Every step edits ONE local form; nothing is saved until
// "Create Character" on the last step sends it all in one request. So leaving halfway never
// leaves a half-made character in the database.
//
// The router only lets you here when you're in a campaign and have no character in it yet.

const router = useRouter()
const campaign = useCampaignStore()

const form = reactive<CharacterForm>({
    character_name: '',
    race_id: null,
    alignment: '',
    character_biography: '',
    class_id: null,
    subclass_id: null,
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
    proficiency_bonus: 2,
    saving_throw_proficiencies: [],
    skill_proficiencies: [],
    skill_expertise: [],
    saving_throw_expertise: [],
    // Step 5: the picked files (uploaded together with everything else on Create).
    character_image: null,
    profile_picture: null,
})

// Steps as data. `fields` says which form fields live on a step, so an error from the API
// (keyed by field) can send the user back to the step where that field is.
const steps = [
    { title: 'Character', fields: ['character_name', 'race_id', 'alignment', 'character_biography', 'class_id', 'subclass_id'] },
    { title: 'Skills/Abilities', fields: [...ABILITIES.map((a) => a.column), 'proficiency_bonus', 'saving_throw_proficiencies', 'saving_throw_expertise', 'skill_proficiencies', 'skill_expertise'] },
    { title: 'Starting Items', fields: [] },
    { title: 'Spells', fields: [] },
    { title: 'Images', fields: ['character_image', 'profile_picture'] },
] as const

const current = ref(0)
const isLast = computed(() => current.value === steps.length - 1)

const errors = ref<FieldErrors>({})
const message = ref('')
const submitting = ref(false)

// Quick checks before leaving a step, so obvious gaps are caught without a round trip.
// The API validates everything again (it's the real authority).
function validateStep(index: number): FieldErrors {
    const found: FieldErrors = {}
    if (index === 0) {
        if (!form.character_name.trim()) found.character_name = ['Your character needs a name.']
        if (form.race_id === null) found.race_id = ['Pick a race.']
        if (!form.alignment) found.alignment = ['Choose an alignment.']
        if (form.class_id === null) found.class_id = ['Pick a class.']
    }
    if (index === 1) {
        for (const a of ABILITIES) {
            const v = form[a.column]
            if (!Number.isInteger(v) || v < 1 || v > 30) found[a.column] = ['1 to 30.']
        }
        const pb = form.proficiency_bonus
        if (!Number.isInteger(pb) || pb < 2 || pb > 6) found.proficiency_bonus = ['Between +2 and +6.']
    }
    return found
}

// Errors of the current step only, so going back doesn't show stale messages of other steps.
function setStepErrors(index: number, found: FieldErrors) {
    const kept = Object.fromEntries(
        Object.entries(errors.value).filter(([k]) => !stepOwns(index, k)),
    )
    errors.value = { ...kept, ...found }
}

function stepOwns(index: number, field: string): boolean {
    return (steps[index]?.fields as readonly string[]).some((f) => field === f || field.startsWith(`${f}.`))
}

// Free movement for now (Next and the step bar never block), so every step's layout can be
// viewed. Required fields are still checked on "Create Character" (see submit()), which
// jumps back to the first step with a problem.
// To bring back per-step checks: run validateStep(i) for each step between current and
// index here, and stop on the first one that returns errors.
function goTo(index: number) {
    if (index < 0 || index >= steps.length) return
    message.value = ''
    current.value = index
}

async function submit() {
    if (submitting.value) return // ignore double clicks / double Enter

    // Re-check all steps (the user may have jumped back and emptied a field).
    for (let i = 0; i < steps.length; i++) {
        const found = validateStep(i)
        setStepErrors(i, found)
        if (Object.keys(found).length > 0) {
            current.value = i
            return
        }
    }

    const campaignId = campaign.current?.campaign_id
    // The step check above guarantees race and class; re-checking here also tells TypeScript
    // they're numbers (not null) from now on.
    if (!campaignId || form.race_id === null || form.class_id === null) return

    submitting.value = true
    message.value = ''
    try {
        await createCharacter(campaignId, {
            ...form,
            character_name: form.character_name.trim(),
            race_id: form.race_id,
            class_id: form.class_id,
            character_biography: form.character_biography.trim() || null,
        })
        // Re-read the campaign so my_character_id is set: the "create your character" panels
        // disappear and the Characters link now opens the character page.
        await campaign.refresh()
        await router.push({ name: 'characters' })
    } catch (e) {
        const parsed = parseApiError(e)
        message.value = parsed.message
        errors.value = parsed.fields
        // Jump to the first step that has an error, so the message is next to its field.
        const firstBad = steps.findIndex((_, i) => Object.keys(parsed.fields).some((k) => stepOwns(i, k)))
        if (firstBad !== -1) current.value = firstBad
    } finally {
        submitting.value = false
    }
}

// Enter in a text field moves to the next step instead of submitting early.
function onEnter() {
    if (isLast.value) submit()
    else goTo(current.value + 1)
}

function stepHasErrors(index: number): boolean {
    return Object.keys(errors.value).some((k) => stepOwns(index, k))
}
</script>

<template>
<div class="mb-5">
    <PanelTitle :img-src="characterImage" title="Create Your Character" :subTitle="campaign.current?.campaign_name ?? ''" />
</div>

<div class="mx-auto w-full max-w-[1000px]">
    <Panel>
        <!-- Step bar -->
        <nav aria-label="Character creation steps">
            <ol class="flex flex-wrap items-center gap-2">
                <li v-for="(step, i) in steps" :key="step.title" class="flex flex-1 items-center gap-2 min-w-[140px]">
                    <button
                        type="button"
                        class="flex items-center gap-2 rounded px-1 py-1 text-left disabled:cursor-not-allowed"
                        :aria-current="i === current ? 'step' : undefined"
                        @click="goTo(i)"
                    >
                        <span
                            class="grid size-8 shrink-0 place-items-center rounded-full border-2 font-bold"
                            :class="stepHasErrors(i)
                                ? 'border-red text-red'
                                : i === current
                                    ? 'border-gold bg-gold text-ink'
                                    : i < current
                                        ? 'border-gold text-almond'
                                        : 'border-stone text-stone'"
                        >{{ i + 1 }}</span>
                        <span class="font-tavern text-sm font-bold" :class="i === current ? 'text-leather' : 'text-stone'">
                            {{ step.title }}
                        </span>
                    </button>
                    <span v-if="i < steps.length - 1" class="hidden h-px flex-1 bg-paper-edge sm:block" aria-hidden="true" />
                </li>
            </ol>
        </nav>

        <Separator />

        <form class="mt-4" novalidate @submit.prevent="onEnter">
            <h3 class="mb-4 font-tavern text-2xl font-bold text-almond">
                Step {{ current + 1 }}: {{ steps[current]?.title }}
            </h3>

            <CharacterBasicsStep v-if="current === 0" v-model="form" :errors="errors"
                :ruleset="campaign.current?.ruleset === '2024' ? '2024' : '2014'" />
            <CharacterSkillsStep v-else-if="current === 1" v-model="form" :errors="errors" />

            <!-- TODO: Starting Items -->
            <p v-else-if="current === 2" class="text-sm text-stone">
                Starting items will be added here later. You can skip this step for now.
            </p>

            <!-- TODO: Spells -->
            <p v-else-if="current === 3" class="text-sm text-stone">
                Spells will be added here later. You can skip this step for now.
            </p>

            <CharacterImagesStep v-else v-model="form" :errors="errors" />

            <p v-if="message" class="mt-5 text-sm text-red" role="alert">{{ message }}</p>

            <div class="mt-6 flex items-center gap-3">
                <Buttons v-if="current > 0" type="button" color="blue" @click="goTo(current - 1)">Back</Buttons>
                <RouterLink v-else :to="{ name: 'home' }" class="text-sm text-stone underline">Cancel</RouterLink>

                <GlyphButton v-if="!isLast" type="submit" class="ms-auto" label="Next"
                    arcaneColor="green" iconType="material" :icon="IconArrowForward" />
                <GlyphButton v-else type="submit" class="ms-auto" :disabled="submitting"
                    :label="submitting ? 'Creating…' : 'Create Character'"
                    arcaneColor="green" iconType="material" :icon="IconPersonAdd" />
            </div>
        </form>
    </Panel>
</div>
</template>
