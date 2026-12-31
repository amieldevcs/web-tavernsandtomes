<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Panel from '@/components/elements/Panel.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import Separator from '@/components/elements/Separator.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconArrowForward from '~icons/material-symbols/ArrowForward'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'
import IconImage from '~icons/material-symbols/Image'
import IconArrowBack from '~icons/material-symbols/ArrowBack'
import SigilIcon from '@/components/common/SigilIcon.vue'
import { useToastStore } from '@/stores/toast'
import CharacterBasicsStep from '@/components/characters/creation/CharacterBasicsStep.vue'
import CharacterClassStep from '@/components/characters/creation/CharacterClassStep.vue'
import CharacterSkillsStep from '@/components/characters/creation/CharacterSkillsStep.vue'
import CharacterImagesStep from '@/components/characters/creation/CharacterImagesStep.vue'
import CharacterItemsStep from '@/components/characters/creation/CharacterItemsStep.vue'
import type { CharacterForm } from '@/components/characters/creation/types'
import { createCharacter } from '@/api/characters'
import { ABILITIES, SCORE_MAX, SCORE_MIN, STARTING_LEVEL, proficiencyBonusForLevel } from '@/lib/abilities'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { startingAnswers, startingProgress } from '@/lib/startingEquipment'
import { useCampaignStore } from '@/stores/campaign'
import characterImage from '@/assets/icons/d20-gold.png'

// Character creation as a step form. Every step edits ONE local form; nothing is saved until
// "Create Character" on the last step sends it all in one request. So leaving halfway never
// leaves a half-made character in the database.
//
// The router only lets you here when you're in a campaign and have no character in it yet.

const router = useRouter()
const campaign = useCampaignStore()
const toast = useToastStore()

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
    saving_throw_proficiencies: [],
    skill_proficiencies: [],
    skill_expertise: [],
    saving_throw_expertise: [],
    starting_equipment: [],
    // Profile step: the picked files (uploaded together with everything else on Create).
    character_image: null,
    profile_picture: null,
})

// Another class has other items, and race and subclass decide what's allowed: start over.
watch(() => [form.race_id, form.class_id, form.subclass_id], () => { form.starting_equipment = [] })

// Steps as data. `fields` says which form fields live on a step, so an error from the API
// (keyed by field) can send the user back to the step where that field is.
// `icon` is shown in the step bar: rpg-awesome names, or a material-symbols component.
// `key` (not the position) decides what a step shows and checks, so steps can be reordered
// by moving a line here.
const steps = [
    { key: 'basics', title: 'Character', icon: 'helmet', fields: ['character_name', 'race_id', 'alignment', 'character_biography'] },
    { key: 'class', title: 'Class', icon: 'crossed-swords', fields: ['class_id', 'subclass_id'] },
    { key: 'profile', title: 'Profile', icon: IconImage, fields: ['character_image', 'profile_picture'] },
    { key: 'skills', title: 'Skills/Abilities', icon: 'muscle-up', fields: [...ABILITIES.map((a) => a.column), 'saving_throw_proficiencies', 'saving_throw_expertise', 'skill_proficiencies', 'skill_expertise'] },
    { key: 'items', title: 'Starting Items', icon: 'ammo-bag', fields: ['starting_equipment'] },
    { key: 'spells', title: 'Spells', icon: 'fairy-wand', fields: [] },
] as const

const current = ref(0)
// Which way the last move went, so the step content slides in from the right when moving
// forward and from the left when going back (like an app's screen stack).
const direction = ref<'forward' | 'back'>('forward')
const currentKey = computed(() => steps[current.value]?.key)
const isLast = computed(() => current.value === steps.length - 1)

const errors = ref<FieldErrors>({})
const message = ref('')
const submitting = ref(false)

// Quick checks before leaving a step, so obvious gaps are caught without a round trip.
// The API validates everything again (it's the real authority).
function validateStep(index: number): FieldErrors {
    const found: FieldErrors = {}
    const key = steps[index]?.key
    if (key === 'basics') {
        if (!form.character_name.trim()) found.character_name = ['Your character needs a name.']
        if (form.race_id === null) found.race_id = ['Pick a race.']
        if (!form.alignment) found.alignment = ['Choose an alignment.']
    }
    if (key === 'class') {
        if (form.class_id === null) found.class_id = ['Pick a class.']
    }
    if (key === 'skills') {
        for (const a of ABILITIES) {
            const v = form[a.column]
            if (!Number.isInteger(v) || v < SCORE_MIN || v > SCORE_MAX) found[a.column] = [`${SCORE_MIN} to ${SCORE_MAX}.`]
        }
    }
    // Skipping the step is fine (the sheet offers it again), half an answer isn't.
    if (key === 'items' && startingProgress(form.starting_equipment) === 'partial') {
        found.starting_equipment = ['Finish choosing your items, or clear them to choose later.']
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
    const fields: readonly string[] = steps[index]?.fields ?? []
    return fields.some((f) => field === f || field.startsWith(`${f}.`))
}

// Free movement for now (Next and the step bar never block), so every step's layout can be
// viewed. Required fields are still checked on "Create Character" (see submit()), which
// jumps back to the first step with a problem.
// To bring back per-step checks: run validateStep(i) for each step between current and
// index here, and stop on the first one that returns errors.
function goTo(index: number) {
    if (index < 0 || index >= steps.length) return
    message.value = ''
    direction.value = index >= current.value ? 'forward' : 'back'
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
            starting_equipment: startingAnswers(form.starting_equipment),
            character_biography: form.character_biography.trim() || null,
        })
        // Re-read the campaign so my_character_id is set: the "create your character" panels
        // disappear and the Characters link now opens the character page.
        await campaign.refresh()
        // The party list badges players without a character: re-read it so we drop ours.
        campaign.loadMembers(true)
        toast.success('Character created', `${form.character_name.trim()} joins the party!`)
        await router.push({ name: 'characters' })
    } catch (e) {
        const parsed = parseApiError(e)
        message.value = parsed.message
        errors.value = parsed.fields
        toast.error('Could not create the character', parsed.message)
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

// One look per step state: errors first, then current, done (before current), upcoming.
type StepState = 'error' | 'current' | 'done' | 'upcoming'
function stepState(index: number): StepState {
    if (stepHasErrors(index)) return 'error'
    if (index === current.value) return 'current'
    return index < current.value ? 'done' : 'upcoming'
}
const STEP_LOOK = {
    error: { sigil: 'danger', box: 'border-red bg-red/10 text-red' },
    current: { sigil: 'gold', box: 'border-gold bg-leather text-cream shadow-[0_0_14px_#ca901166] scale-[1.02]' },
    done: { sigil: 'secondary', box: 'border-paper-edge bg-parchment text-leather hover:border-gold' },
    upcoming: { sigil: 'stone', box: 'border-stone/60 bg-parchment/60 text-stone hover:border-paper-edge hover:text-almond' },
} as const
</script>

<template>
<div class="mb-5">
    <PanelTitle :img-src="characterImage" title="Create Your Character" :subTitle="campaign.current?.campaign_name ?? ''" />
</div>

<div class="w-full">
    <Panel>
        <!-- Step bar: a rectangle per step with its icon in a ring popping out on the left.
             No connecting line; colour says where you are (gold = here, green ring = visited,
             red = has errors). -->
        <nav aria-label="Character creation steps">
            <ol class="grid grid-cols-2 gap-x-6 gap-y-4 ps-5 sm:grid-cols-3 lg:grid-cols-6">
                <li v-for="(step, i) in steps" :key="step.title">
                    <button
                        type="button"
                        class="relative flex h-12 w-full items-center rounded-md border-2 ps-9 pe-3 text-left transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                        :class="STEP_LOOK[stepState(i)].box"
                        :aria-current="i === current ? 'step' : undefined"
                        :aria-label="`Step ${i + 1}: ${step.title}`"
                        @click="goTo(i)"
                    >
                        <span
                            class="absolute top-1/2 -left-5 grid size-10 -translate-y-1/2 place-items-center rounded-full border-2 bg-dark-brown transition-all duration-300"
                            :class="i === current ? 'border-gold shadow-[0_0_10px_#ca9011aa]' : 'border-paper-edge'"
                        >
                            <SigilIcon :icon="step.icon" :color="STEP_LOOK[stepState(i)].sigil" :size="32" :glow="i === current" />
                        </span>
                        <span class="font-tavern text-[15px] leading-tight font-bold">{{ step.title }}</span>
                    </button>
                </li>
            </ol>
        </nav>

        <Separator />

        <form class="mt-4" novalidate @submit.prevent="onEnter">
            <!-- Each step slides in (from the right going forward, from the left going back)
                 while the previous one fades out the other way. The slide is shorter than the
                 panel's padding, so nothing has to be clipped (that would also cut off dropdowns
                 and the buttons' glow). -->
            <Transition
                mode="out-in"
                enter-active-class="transition duration-250 ease-out motion-reduce:transition-none"
                leave-active-class="transition duration-150 ease-in motion-reduce:transition-none"
                :enter-from-class="direction === 'forward' ? 'translate-x-4 opacity-0' : '-translate-x-4 opacity-0'"
                :leave-to-class="direction === 'forward' ? '-translate-x-4 opacity-0' : 'translate-x-4 opacity-0'"
            >
                <div :key="current">
                    <h3 class="mb-4 font-tavern text-2xl font-bold text-almond">
                        Step {{ current + 1 }}: {{ steps[current]?.title }}
                    </h3>

                    <CharacterBasicsStep v-if="currentKey === 'basics'" v-model="form" :errors="errors"
                        :ruleset="campaign.current?.ruleset === '2024' ? '2024' : '2014'" />
                    <CharacterClassStep v-else-if="currentKey === 'class'" v-model="form" :errors="errors"
                        :ruleset="campaign.current?.ruleset === '2024' ? '2024' : '2014'" />
                    <CharacterImagesStep v-else-if="currentKey === 'profile'" v-model="form" :errors="errors" />
                    <CharacterSkillsStep v-else-if="currentKey === 'skills'" v-model="form" :errors="errors"
                        :proficiency-bonus="proficiencyBonusForLevel(STARTING_LEVEL)" />

                    <CharacterItemsStep v-else-if="currentKey === 'items'" v-model="form" :errors="errors" />

                    <!-- TODO: Spells -->
                    <p v-else-if="currentKey === 'spells'" class="text-sm text-stone">
                        Spells will be added here later. You can skip this step for now.
                    </p>

                </div>
            </Transition>

            <p v-if="message" class="mt-5 text-sm text-red" role="alert">{{ message }}</p>

            <!-- Padding keeps the hover glow inside the panel -->
            <div class="mt-6 flex items-center gap-3 px-3 pb-3">
                <GlyphButton v-if="current > 0" type="button" label="Back" intent="secondary"
                    iconType="material" :icon="IconArrowBack" @click="goTo(current - 1)" />
                <RouterLink v-else :to="{ name: 'home' }" class="text-sm text-stone underline">Cancel</RouterLink>

                <GlyphButton v-if="!isLast" type="submit" class="ms-auto" label="Next"
                    intent="secondary" iconType="material" :icon="IconArrowForward" />
                <GlyphButton v-else type="submit" class="ms-auto" :disabled="submitting"
                    :loading="submitting" :label="submitting ? 'Creating…' : 'Create Character'"
                    intent="success" iconType="material" :icon="IconPersonAdd" />
            </div>
        </form>
    </Panel>
</div>
</template>
