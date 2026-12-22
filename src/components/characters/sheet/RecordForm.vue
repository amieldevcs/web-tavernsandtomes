<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import FormActions from './FormActions.vue'
import LanguagePicker from './LanguagePicker.vue'
import LevelStepper from './LevelStepper.vue'
import { updateCharacter } from '@/api/characters'
import { useRuleset } from '@/composables/useRuleset'
import { useSheetEditor } from '@/composables/useSheetEditor'
import { ALIGNMENTS } from '@/lib/abilities'
import { spokenLanguages } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// Edits the Character Record: everything about a character that a story can change.
const props = defineProps<{ character: CharacterSheet }>()
const emit = defineEmits<{ done: [] }>()

const { rules, ruleset, races, classes } = useRuleset()
onMounted(() => rules.load(ruleset.value))

const { saving, errors, message, save } = useSheetEditor()

const c = props.character
// "One of your choice" is a note from the race's text, not a language to tick.
const startLanguages = spokenLanguages(c).filter((l) => l !== 'One of your choice')
const form = reactive({
    level: c.level,
    race_id: c.race.id as number | null,
    class_id: c.character_class.id as number | null,
    subclass_id: c.subclass?.id ?? null,
    alignment: c.alignment,
    languages: startLanguages,
})
const multiclassed = c.classes.length > 1
// The extra classes: only their subclass is picked here. Taking, levelling and dropping a class
// happens in Class & Levels.
const extras = reactive(c.classes.slice(1).map((k) => ({ class_id: k.id, name: k.name, level: k.level, subclass_id: k.subclass?.id ?? null })))
const missing = ref<{ race_id?: string; class_id?: string }>({})

const raceOptions = computed<SearchOption[]>(() => races.value.map((r) => ({ value: r.id, label: r.name })))
const classOptions = computed<SearchOption[]>(() => 
    classes.value
        .filter((k) => !c.classes.slice(1).some((extra) => extra.id === k.id)) // already taken as an extra class
        .map((k) => ({ value: k.id, label: k.name })))
const chosenClass = computed(() => classes.value.find((k) => k.id === form.class_id))
function subclassOptions(classId: number | null): SearchOption[] {
    return (classes.value.find((k) => k.id === classId)?.subclasses ?? []).map((s) => ({ value: s.id, label: s.name }))
}
// Keeps an alignment that isn't one of the nine (e.g. "Unaligned") selectable.
const alignments = computed(() => [...new Set([...ALIGNMENTS, c.alignment])])

// A subclass belongs to one class, so another class starts without one.
watch(() => form.class_id, () => (form.subclass_id = null))

async function submit() {
    missing.value = {
        race_id: form.race_id === null ? 'Pick a race.' : undefined,
        class_id: form.class_id === null ? 'Pick a class.' : undefined,
    }
    const { race_id, class_id, languages, level, ...rest } = form
    if (race_id === null || class_id === null) return

    // Languages are only sent when changed: until then they keep following the race.
    const changed = languages.join() !== startLanguages.join()
    // The API takes the extra classes as one complete list.
    const multiclasses = extras.map((k) => ({ class_id: k.class_id, subclass_id: k.subclass_id, level: k.level }))
    const body = { ...rest, race_id, class_id, ...(multiclassed ? { multiclasses } : { level }), ...(changed ? { languages } : {}) }
    if (await save(() => updateCharacter(c.id, body), 'Character record saved')) emit('done')
}

const labelClass = 'block font-playfair font-bold text-maroon'
</script>

<template>
    <form novalidate aria-label="Edit character record" class="grid gap-4" @submit.prevent="submit">
        <p v-if="rules.loading" class="text-sm text-almond" role="status">Loading races and classes…</p>
        <p v-else-if="rules.error" class="text-sm text-maroon" role="alert">
            Couldn't load the races and classes.
            <button type="button" class="underline" @click="rules.load(ruleset)">Try again</button>
        </p>

        <div class="flex flex-wrap items-center justify-between gap-2">
            <span :class="labelClass">Level</span>
            <LevelStepper v-if="!multiclassed" v-model="form.level" label="Level" />
            <!-- With several classes a level belongs to one of them, so it's set there. -->
            <p v-else class="text-sm text-almond">{{ c.level }} in total, set per class in Class &amp; Levels.</p>
            <p v-if="errors.level" class="basis-full text-sm text-maroon" role="alert">{{ errors.level[0] }}</p>
        </div>

        <div>
            <label for="record-race" :class="labelClass">Race</label>
            <SearchSelect id="record-race" v-model="form.race_id" :options="raceOptions" placeholder="Search races…"
                :disabled="!raceOptions.length" :invalid="!!(missing.race_id || errors.race_id)" />
            <p v-if="missing.race_id || errors.race_id" class="text-sm text-maroon" role="alert">{{ missing.race_id ?? errors.race_id?.[0] }}</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label for="record-class" :class="labelClass">{{ multiclassed ? 'Starting Class' : 'Class' }}</label>
                <SearchSelect id="record-class" v-model="form.class_id" :options="classOptions" placeholder="Search classes…"
                    :disabled="!classOptions.length" :invalid="!!(missing.class_id || errors.class_id)" />
                <p v-if="missing.class_id || errors.class_id" class="text-sm text-maroon" role="alert">{{ missing.class_id ?? errors.class_id?.[0] }}</p>
            </div>
            <div>
                <label for="record-subclass" :class="labelClass">Subclass</label>
                <SearchSelect id="record-subclass" v-model="form.subclass_id" :options="subclassOptions(form.class_id)" placeholder="None yet"
                    :disabled="!subclassOptions(form.class_id).length" :invalid="!!errors.subclass_id" />
                <p v-if="errors.subclass_id" class="text-sm text-maroon" role="alert">{{ errors.subclass_id[0] }}</p>
                <p v-else-if="chosenClass" class="text-xs text-almond">Chosen at {{ chosenClass.name }} level {{ chosenClass.subclass_level }}.</p>
            </div>
        </div>

        <div v-for="(k, i) in extras" :key="k.class_id">
            <label :for="`record-subclass-${k.class_id}`" :class="labelClass">{{ k.name }} Subclass</label>
            <SearchSelect :id="`record-subclass-${k.class_id}`" v-model="k.subclass_id" :options="subclassOptions(k.class_id)" placeholder="None yet"
                :disabled="!subclassOptions(k.class_id).length" :invalid="!!errors[`multiclasses.${i}.subclass_id`]" />
            <p v-if="errors[`multiclasses.${i}.subclass_id`]" class="text-sm text-maroon" role="alert">{{ errors[`multiclasses.${i}.subclass_id`]![0] }}</p>
        </div>

        <div>
            <label for="record-alignment" :class="labelClass">Alignment</label>
            <select id="record-alignment" v-model="form.alignment"
                class="block w-full border-0 border-b-2 border-stone bg-transparent px-0 py-2 focus:border-gold focus:ring-0 focus:outline-none">
                <option v-for="a in alignments" :key="a" :value="a">{{ a }}</option>
            </select>
            <p v-if="errors.alignment" class="text-sm text-maroon" role="alert">{{ errors.alignment[0] }}</p>
        </div>

        <div>
            <span :class="labelClass" class="mb-1.5">Languages</span>
            <LanguagePicker v-model="form.languages" />
        </div>

        <FormActions label="Save Record" :saving="saving" :message="message" @cancel="emit('done')" />
    </form>
</template>
