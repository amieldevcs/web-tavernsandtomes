<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import { ALIGNMENTS } from '@/lib/abilities'
import { useRulesStore } from '@/stores/rules'
import type { Ruleset } from '@/types/rules'
import type { CharacterForm, StepErrors } from './types'

// Step 1: who the character is. The parent owns the form; we edit it through v-model.
const form = defineModel<CharacterForm>({ required: true })
const props = defineProps<{
    errors: StepErrors
    // The campaign's ruleset: a 2014 campaign only offers 2014 races and classes.
    ruleset: Ruleset
}>()

// Races and classes come from the API (the rules tables), cached in the rules store.
const rules = useRulesStore()
onMounted(() => rules.load(props.ruleset))

const raceOptions = computed<SearchOption[]>(() =>
    (rules.races[props.ruleset] ?? []).map((r) => ({ value: r.id, label: r.name })))

const classes = computed(() => rules.classes[props.ruleset] ?? [])
const classOptions = computed<SearchOption[]>(() =>
    classes.value.map((c) => ({ value: c.id, label: c.name, hint: `d${c.hit_die}` })))

const chosenClass = computed(() => classes.value.find((c) => c.id === form.value.class_id) ?? null)

// Only the subclasses of the chosen class (they arrive nested in each class, so no extra request).
const subclassOptions = computed<SearchOption[]>(() =>
    (chosenClass.value?.subclasses ?? []).map((s) => ({
        value: s.id,
        label: s.name,
        hint: s.caster_type === 'third' ? 'Spellcaster' : undefined,
    })))

// Changing the class drops a subclass that belongs to the old class (no Champion Wizards).
watch(() => form.value.class_id, () => {
    const stillValid = subclassOptions.value.some((s) => s.value === form.value.subclass_id)
    if (!stillValid) form.value.subclass_id = null
})

const inputClass =
    'block w-full py-2 px-0 bg-transparent border-0 border-b-2 appearance-none focus:outline-none focus:ring-0 focus:border-gold'
const labelClass = 'block font-tavern font-bold text-stone text-sm mb-1'
</script>

<template>
<div class="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
    <div class="md:col-span-2">
        <label for="character_name" :class="labelClass">Character Name *</label>
        <input id="character_name" v-model="form.character_name" type="text" maxlength="255" autocomplete="off"
            :class="[inputClass, errors.character_name ? 'border-red' : 'border-stone']" />
        <p v-if="errors.character_name" class="mt-1 text-sm text-red" role="alert">{{ errors.character_name[0] }}</p>
    </div>

    <!-- Loading / error state for the race and class lists, shown once above both pickers. -->
    <p v-if="rules.loading" class="md:col-span-2 text-sm text-stone">Loading races and classes…</p>
    <p v-else-if="rules.error" class="md:col-span-2 text-sm text-red" role="alert">
        Couldn't load races and classes.
        <button type="button" class="underline" @click="rules.load(ruleset)">Try again</button>
    </p>

    <div>
        <label for="race_id" :class="labelClass">Race *</label>
        <SearchSelect id="race_id" v-model="form.race_id" :options="raceOptions"
            placeholder="Search races…" :disabled="raceOptions.length === 0" :invalid="!!errors.race_id" />
        <p v-if="errors.race_id" class="mt-1 text-sm text-red" role="alert">{{ errors.race_id[0] }}</p>
    </div>

    <div>
        <label for="alignment" :class="labelClass">Alignment *</label>
        <select id="alignment" v-model="form.alignment"
            :class="[inputClass, errors.alignment ? 'border-red' : 'border-stone']">
            <option value="" disabled>Choose an alignment…</option>
            <option v-for="a in ALIGNMENTS" :key="a" :value="a">{{ a }}</option>
        </select>
        <p v-if="errors.alignment" class="mt-1 text-sm text-red" role="alert">{{ errors.alignment[0] }}</p>
    </div>

    <div>
        <label for="class_id" :class="labelClass">Class *</label>
        <SearchSelect id="class_id" v-model="form.class_id" :options="classOptions"
            placeholder="Search classes…" :disabled="classOptions.length === 0" :invalid="!!errors.class_id" />
        <p v-if="errors.class_id" class="mt-1 text-sm text-red" role="alert">{{ errors.class_id[0] }}</p>
    </div>

    <div>
        <label for="subclass_id" :class="labelClass">Subclass</label>
        <!-- Disabled until a class is chosen: the list depends on it. -->
        <SearchSelect id="subclass_id" v-model="form.subclass_id" :options="subclassOptions"
            :placeholder="chosenClass ? 'Search subclasses…' : 'Choose a class first'"
            :disabled="!chosenClass" :invalid="!!errors.subclass_id" />
        <p v-if="errors.subclass_id" class="mt-1 text-sm text-red" role="alert">{{ errors.subclass_id[0] }}</p>
        <p v-else-if="chosenClass" class="mt-1 text-xs text-stone">
            Optional. {{ chosenClass.name }}s choose it at level {{ chosenClass.subclass_level }}.
        </p>
    </div>

    <div class="md:col-span-2">
        <label for="character_biography" :class="labelClass">Biography</label>
        <textarea id="character_biography" v-model="form.character_biography" rows="5" maxlength="20000"
            placeholder="Where do they come from? What drives them?"
            :class="[inputClass, errors.character_biography ? 'border-red' : 'border-stone']" />
        <p v-if="errors.character_biography" class="mt-1 text-sm text-red" role="alert">{{ errors.character_biography[0] }}</p>
    </div>
</div>
</template>
