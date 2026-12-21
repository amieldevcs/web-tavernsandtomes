<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import IconCheck from '~icons/material-symbols/Check'
import { useRulesStore } from '@/stores/rules'
import type { CasterType, Ruleset } from '@/types/rules'
import type { CharacterForm, StepErrors } from './types'

// Step 2: pick a class from cards on the left; its details, the subclass dropdown and the
// chosen subclass's description show on the right.
const form = defineModel<CharacterForm>({ required: true })
const props = defineProps<{
    errors: StepErrors
    // The campaign's ruleset: a 2014 campaign only offers 2014 classes.
    ruleset: Ruleset
}>()

// Same cached rules store as step 1 (already loaded there, so usually instant here).
const rules = useRulesStore()
onMounted(() => rules.load(props.ruleset))

const classes = computed(() => rules.classes[props.ruleset] ?? [])
const chosenClass = computed(() => classes.value.find((c) => c.id === form.value.class_id) ?? null)

const subclassOptions = computed<SearchOption[]>(() =>
    (chosenClass.value?.subclasses ?? []).map((s) => ({
        value: s.id,
        label: s.name,
        hint: s.caster_type === 'third' ? 'Spellcaster' : undefined,
    })))

const chosenSubclass = computed(() =>
    chosenClass.value?.subclasses.find((s) => s.id === form.value.subclass_id) ?? null)

// Changing the class drops a subclass that belongs to the old class (no Champion Wizards).
watch(() => form.value.class_id, () => {
    if (!chosenSubclass.value) form.value.subclass_id = null
})

// Clicking the chosen card again keeps it chosen (a class is required, so no "unpick").
function pick(id: number) {
    form.value.class_id = id
}

// ---- Class banners ---------------------------------------------------------------------
// Every src/assets/classes/banner-{class slug}-3x2.* file, found by Vite (any of these image
// types). Dropping a new file in the folder is enough: no import or list to update.
const bannerFiles = import.meta.glob<string>('/src/assets/classes/banner-*-3x2.{webp,jpeg,jpg,png,avif}', {
    eager: true,
    import: 'default',
    query: '?url',
})

// "/src/assets/classes/banner-bard-3x2.webp" -> { "banner-bard-3x2": url }, so the file type
// doesn't matter when looking one up.
const bannerUrls = Object.fromEntries(
    Object.entries(bannerFiles).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]),
)

// A class without a file still gets an <img>, pointing at the file it's waiting for. The
// browser shows it as a broken image with the alt text (the file name), so it's easy to see
// which banners still have to be made.
function banner(slug: string): { src: string; alt: string } {
    const name = `banner-${slug}-3x2`
    const url = bannerUrls[name]
    return url
        ? { src: url, alt: '' } // decorative: the class name is written over it
        : { src: `/src/assets/classes/${name}.webp`, alt: `Missing: ${name}` }
}

// Plain-language labels for the rules' spellcasting keys.
const CASTER_LABEL: Record<CasterType, string> = {
    full: 'Full caster',
    half: 'Half caster',
    artificer: 'Half caster',
    third: 'Third caster',
    pact: 'Pact magic',
    none: 'No spellcasting',
}

function abilityLabel(key: string | null): string | null {
    return key ? key.toUpperCase() : null
}

// The facts shown as small tiles in the detail panel. Rows without a value are skipped
// (e.g. a Fighter has no spellcasting ability).
const classFacts = computed(() => {
    const c = chosenClass.value
    if (!c) return []
    return [
        { label: 'Hit Die', value: `d${c.hit_die}` },
        { label: 'Spellcasting', value: CASTER_LABEL[c.caster_type] },
        { label: 'Casting Ability', value: abilityLabel(c.spellcasting_ability) },
        { label: 'Spells', value: c.spell_preparation === 'known' ? 'Known' : c.spell_preparation === 'prepared' ? 'Prepared' : null },
        { label: 'Subclass at', value: `Level ${c.subclass_level}` },
    ].filter((f): f is { label: string; value: string } => f.value !== null)
})

const labelClass = 'block font-tavern font-bold text-stone text-sm mb-1'
</script>

<template>
<div>
    <!-- Loading / error / empty states for the class list -->
    <p v-if="rules.loading && classes.length === 0" class="text-sm text-stone">Loading classes…</p>
    <p v-else-if="rules.error && classes.length === 0" class="text-sm text-red" role="alert">
        Couldn't load the classes.
        <button type="button" class="underline" @click="rules.load(ruleset)">Try again</button>
    </p>
    <p v-else-if="classes.length === 0" class="text-sm text-stone">
        No classes are available for the {{ ruleset }} rules yet.
    </p>

    <div v-else class="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <!-- Left: one card per class -->
        <div class="lg:col-span-3">
            <p v-if="errors.class_id" class="mb-2 text-sm text-red" role="alert">{{ errors.class_id[0] }}</p>
            <div
                class="grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto p-1"
                role="group"
                aria-label="Classes"
            >
                <button
                    v-for="c in classes"
                    :key="c.id"
                    type="button"
                    class="group relative block aspect-[3/2] overflow-hidden rounded-sm border-2 bg-leather text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    :class="c.id === form.class_id
                        ? 'border-gold shadow-[0_0_14px_#ca901188]'
                        : 'border-paper-edge/60 hover:-translate-y-0.5 hover:border-gold/70'"
                    :aria-pressed="c.id === form.class_id"
                    @click="pick(c.id)"
                >
                    <!-- Fills the whole card, which is 3:2 like the files. The light text is only
                         seen when the banner is missing (the browser shows the alt text). -->
                    <img
                        v-bind="banner(c.slug)"
                        class="absolute inset-0 size-full object-cover text-sm text-cream transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />

                    <!-- Name over the bottom of the image. The dark fade keeps the white text
                         readable on bright banners. -->
                    <span class="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-2 bg-linear-to-t from-black/85 via-black/50 to-transparent px-3 pt-10 pb-2 text-white">
                        <span class="truncate font-tavern text-xl font-bold">{{ c.name }}</span>
                        <span class="shrink-0 text-sm font-bold">d{{ c.hit_die }}</span>
                    </span>

                    <!-- Check badge on the chosen class -->
                    <span
                        v-if="c.id === form.class_id"
                        class="absolute top-2 right-2 grid size-7 place-items-center rounded-full border-2 border-cream bg-gold text-ink shadow"
                        aria-hidden="true"
                    >
                        <IconCheck class="size-5" />
                    </span>
                </button>
            </div>
        </div>

        <!-- Right: details of the chosen class + subclass -->
        <aside class="lg:col-span-2" aria-live="polite">
            <div v-if="!chosenClass" class="grid h-full min-h-48 place-items-center rounded-lg border-2 border-dashed border-paper-edge/60 p-6 text-center text-sm text-stone">
                Pick a class on the left to see what it can do.
            </div>

            <div v-else class="flex flex-col gap-4 lg:sticky lg:top-4">
                <div>
                    <h4 class="font-tavern text-2xl font-bold text-almond">{{ chosenClass.name }}</h4>
                    <p v-if="chosenClass.source" class="text-xs text-stone">{{ chosenClass.source }}</p>
                </div>

                <dl class="grid grid-cols-2 gap-2">
                    <div v-for="f in classFacts" :key="f.label" class="rounded border border-paper-edge/50 bg-cream/50 px-2 py-1">
                        <dt class="text-[11px] font-bold uppercase tracking-wide text-stone">{{ f.label }}</dt>
                        <dd class="font-tavern font-bold text-leather">{{ f.value }}</dd>
                    </div>
                </dl>

                <p v-if="chosenClass.description" class="whitespace-pre-line text-sm text-ink">{{ chosenClass.description }}</p>
                <p v-else class="text-sm italic text-stone">No description for this class yet.</p>

                <!-- What a new (level 1) character of this class starts with -->
                <section v-if="chosenClass.level_1_features.length > 0">
                    <h5 class="mb-1 font-tavern font-bold text-almond">Level 1 Features</h5>
                    <ul class="flex flex-col gap-1">
                        <li v-for="feat in chosenClass.level_1_features" :key="feat.id">
                            <details class="group rounded border border-paper-edge/40 bg-cream/40 px-2 py-1">
                                <summary class="cursor-pointer text-sm font-bold text-leather">{{ feat.name }}</summary>
                                <p class="mt-1 whitespace-pre-line text-sm text-ink">{{ feat.description }}</p>
                            </details>
                        </li>
                    </ul>
                </section>

                <!-- Subclass: dropdown, then its description once picked -->
                <div class="border-t border-paper-edge/50 pt-4">
                    <label for="subclass_id" :class="labelClass">Subclass</label>
                    <SearchSelect id="subclass_id" v-model="form.subclass_id" :options="subclassOptions"
                        placeholder="Search subclasses…" :disabled="subclassOptions.length === 0"
                        :invalid="!!errors.subclass_id" />
                    <p v-if="errors.subclass_id" class="mt-1 text-sm text-red" role="alert">{{ errors.subclass_id[0] }}</p>
                    <p v-else class="mt-1 text-xs text-stone">
                        Optional. {{ chosenClass.name }}s choose it at level {{ chosenClass.subclass_level }}.
                    </p>

                    <div v-if="chosenSubclass" class="mt-3 rounded-lg border border-paper-edge/50 bg-cream/50 p-3">
                        <h5 class="font-tavern text-lg font-bold text-almond">{{ chosenSubclass.name }}</h5>
                        <p v-if="chosenSubclass.caster_type" class="text-xs font-bold text-stone">
                            {{ CASTER_LABEL[chosenSubclass.caster_type] }}<template v-if="chosenSubclass.spellcasting_ability"> · {{ abilityLabel(chosenSubclass.spellcasting_ability) }}</template>
                        </p>
                        <p v-if="chosenSubclass.description" class="mt-1 whitespace-pre-line text-sm text-ink">{{ chosenSubclass.description }}</p>
                        <p v-else class="mt-1 text-sm italic text-stone">No description for this subclass yet.</p>
                    </div>
                </div>
            </div>
        </aside>
    </div>
</div>
</template>
