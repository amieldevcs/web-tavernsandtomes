<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import FormActions from './FormActions.vue'
import LevelStepper from './LevelStepper.vue'
import SheetPanel from './SheetPanel.vue'
import { updateCharacter } from '@/api/characters'
import { useRuleset } from '@/composables/useRuleset'
import { useSheetEditor } from '@/composables/useSheetEditor'
import { MAX_LEVEL } from '@/lib/abilities'
import { spellcastingOf } from '@/lib/spellcasting'
import type { CharacterSheet } from '@/types/character'

// Levelling up and multiclassing: one row per class with its subclass, its level and what it
// gives. Everything edits a draft first, so the numbers can be compared before saving.
const props = defineProps<{ character: CharacterSheet }>()

const { rules, ruleset, classes } = useRuleset()
onMounted(() => rules.load(ruleset.value))
const { saving, errors, message, save, clear } = useSheetEditor()

interface Row {
    key: number // for v-for: a new row has no class yet
    class_id: number | null
    subclass_id: number | null
    level: number
}
let nextKey = 0
const saved = () => props.character.classes.map((k): Row =>
    ({ key: nextKey++, class_id: k.id, subclass_id: k.subclass?.id ?? null, level: k.level }))

const rows = ref<Row[]>(saved())
const missingClass = ref(false)

// A new version of the character (saved here, or in the record above) restarts the draft.
watch(() => props.character, reset)
function reset() {
    rows.value = saved()
    missingClass.value = false
    clear()
}

const total = computed(() => rows.value.reduce((sum, r) => sum + r.level, 0))
const signature = (list: { class_id: number | null; subclass_id: number | null; level: number }[]) =>
    JSON.stringify(list.map((r) => [r.class_id, r.subclass_id, r.level]))
const changed = computed(() => signature(rows.value) !== signature(
    props.character.classes.map((k) => ({ class_id: k.id, subclass_id: k.subclass?.id ?? null, level: k.level }))))

function ruleOf(row: Row) {
    return classes.value.find((k) => k.id === row.class_id) ?? null
}

// A class can be taken once, so the ones in other rows aren't offered.
function classOptions(row: Row): SearchOption[] {
    const taken = rows.value.filter((r) => r !== row).map((r) => r.class_id)
    return classes.value.filter((k) => !taken.includes(k.id)).map((k) => ({ value: k.id, label: k.name, hint: `d${k.hit_die}` }))
}
function subclassOptions(row: Row): SearchOption[] {
    return (ruleOf(row)?.subclasses ?? []).map((s) => ({ value: s.id, label: s.name }))
}

function pickClass(row: Row, id: number | null) {
    if (row.class_id === id) return
    row.class_id = id
    row.subclass_id = null // belonged to the old class
}

// What the class gives at its level. Shown as soon as a class is picked, before saving.
function facts(row: Row) {
    const rule = ruleOf(row)
    if (!rule) return []
    const subclass = rule.subclasses.find((s) => s.id === row.subclass_id) ?? null
    const magic = spellcastingOf(rule, subclass, row.level, props.character.abilities, ruleset.value)
    const list = [{ label: 'HP Die', value: `${row.level}d${rule.hit_die}`, note: '' }]
    if (!magic) return [...list, { label: 'Spellcasting', value: 'None', note: '' }]
    return [
        ...list,
        { label: 'Spellcasting Ability', value: magic.abilityLabel, note: '' },
        {
            label: magic.kind === 'known' ? 'Spells Known' : 'Spells Prepared',
            value: magic.count === null ? '—' : String(magic.count),
            note: row.level < magic.startsAt ? `Starts at level ${magic.startsAt}` : '',
        },
    ]
}

function addClass() {
    rows.value.push({ key: nextKey++, class_id: null, subclass_id: null, level: 1 })
}
function removeRow(row: Row) {
    rows.value = rows.value.filter((r) => r !== row)
}

async function submit() {
    missingClass.value = rows.value.some((r) => r.class_id === null)
    if (missingClass.value) return
    const [starting, ...extra] = rows.value
    await save(() => updateCharacter(props.character.id, {
        subclass_id: starting!.subclass_id,
        level: total.value,
        multiclasses: extra.map((r) => ({ class_id: r.class_id!, subclass_id: r.subclass_id, level: r.level })),
    }), 'Levels saved')
}

// API messages are keyed per row (multiclasses.0.class_id), but the draft can't really produce
// them; the first one is shown with the general message.
const problem = computed(() => Object.values(errors.value)[0]?.[0] ?? message.value)

const labelClass = 'block font-playfair text-sm font-bold text-maroon'
</script>

<template>
    <SheetPanel title="Class & Levels" icon="crossed-swords">
        <form novalidate aria-label="Classes and levels" @submit.prevent="submit">
            <p v-if="rules.loading && !classes.length" class="text-sm text-almond" role="status">Loading classes…</p>
            <p v-else-if="rules.error && !classes.length" class="text-sm text-maroon" role="alert">
                Couldn't load the classes.
                <button type="button" class="underline" @click="rules.load(ruleset)">Try again</button>
            </p>

            <ul v-else class="divide-y divide-paper-edge/60">
                <li v-for="(row, i) in rows" :key="row.key" class="grid gap-x-6 gap-y-3 py-4 first:pt-0 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
                    <div>
                        <label :for="`class-${row.key}`" :class="labelClass">{{ i === 0 ? 'Starting Class' : 'Class' }}</label>
                        <!-- The starting class is changed in the Character Record. -->
                        <p v-if="i === 0" :id="`class-${row.key}`" class="py-1 font-tavern text-2xl leading-tight text-ink">{{ character.character_class.name }}</p>
                        <template v-else>
                            <SearchSelect
                                :id="`class-${row.key}`" :model-value="row.class_id" :options="classOptions(row)" placeholder="Choose a class…"
                                :invalid="missingClass && row.class_id === null" @update:model-value="pickClass(row, $event)"
                            />
                            <p v-if="missingClass && row.class_id === null" class="text-sm text-maroon" role="alert">Pick a class, or remove this row.</p>
                        </template>
                    </div>

                    <div>
                        <label :for="`subclass-${row.key}`" :class="labelClass">Subclass</label>
                        <SearchSelect
                            :id="`subclass-${row.key}`" v-model="row.subclass_id" :options="subclassOptions(row)"
                            placeholder="None yet" :disabled="!subclassOptions(row).length"
                        />
                        <p v-if="ruleOf(row) && row.level < ruleOf(row)!.subclass_level" class="text-xs text-almond">
                            Chosen at {{ ruleOf(row)!.name }} level {{ ruleOf(row)!.subclass_level }}.
                        </p>
                    </div>

                    <div class="sm:col-span-2 lg:col-span-1">
                        <span :class="labelClass" class="mb-1">Level</span>
                        <LevelStepper
                            v-model="row.level" :label="`${ruleOf(row)?.name ?? 'New class'} level`"
                            :max="row.level + MAX_LEVEL - total"
                        />
                    </div>

                    <dl v-if="facts(row).length" class="grid gap-2 sm:col-span-2 sm:grid-cols-3 lg:col-span-3">
                        <div v-for="f in facts(row)" :key="f.label" class="border border-paper-edge bg-cream/60 px-3 py-2 text-center">
                            <dt class="font-playfair text-sm font-bold text-maroon">{{ f.label }}</dt>
                            <dd class="font-tavern text-xl leading-tight text-ink">{{ f.value }}</dd>
                            <dd v-if="f.note" class="text-xs text-almond">{{ f.note }}</dd>
                        </div>
                    </dl>

                    <div v-if="i > 0" class="sm:col-span-2 lg:col-span-3">
                        <button type="button" class="p-1 text-sm text-maroon underline hover:text-leather" @click="removeRow(row)">
                            Remove {{ ruleOf(row)?.name ?? 'this class' }}
                        </button>
                    </div>
                </li>
            </ul>

            <div class="mt-2 flex flex-wrap items-center justify-between gap-4 border-t border-paper-edge pt-4">
                <p class="font-playfair font-bold text-maroon">
                    Character level <span class="ms-1 font-tavern text-2xl text-ink">{{ total }}</span>
                    <span v-if="total !== character.level" class="ms-2 font-sans text-sm font-normal text-almond">was {{ character.level }}</span>
                </p>
                <GlyphButton
                    label="Multi-class" size="sm" intent="secondary" icon="crossed-swords"
                    :disabled="total >= MAX_LEVEL || !classes.length" @click="addClass"
                />
            </div>

            <FormActions v-if="changed" label="Save Levels" :saving="saving" :message="problem" @cancel="reset" />
        </form>
    </SheetPanel>
</template>
