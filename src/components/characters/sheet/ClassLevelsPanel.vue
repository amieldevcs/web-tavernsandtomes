<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import FormActions from './FormActions.vue'
import LevelStepper from './LevelStepper.vue'
import SheetPanel from './SheetPanel.vue'
import { updateCharacter } from '@/api/characters'
import { useRuleset } from '@/composables/useRuleset'
import { useSheetEditable, useSheetEditor } from '@/composables/useSheetEditor'
import { MAX_LEVEL } from '@/lib/abilities'
import { spellcastingOf } from '@/lib/spellcasting'
import type { CharacterSheet } from '@/types/character'

// Levelling up and multiclassing: one short row per class with its level and what it gives.
// Everything edits a draft first, so the numbers can be compared before saving. Subclasses are only
// shown here; they're picked in the Character Record.
const props = defineProps<{ character: CharacterSheet }>()

const { rules, ruleset, classes } = useRuleset()
onMounted(() => rules.load(ruleset.value))
const { saving, errors, message, save, clear } = useSheetEditor()
const editable = useSheetEditable() // false: only the levels, nothing to change

// Off for now. Characters that already have more classes keep them, and can still level or remove them.
const MULTICLASS_ENABLED = false

interface Row {
    key: number // for v-for: a new row has no class yet
    class_id: number | null
    subclass_id: number | null
    level: number
    isNew?: boolean // added here, not saved yet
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
function subclassName(row: Row): string {
    return ruleOf(row)?.subclasses.find((s) => s.id === row.subclass_id)?.name ?? 'No subclass yet'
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
        { label: 'Spell Ability', value: magic.ability.toUpperCase(), note: '' },
        {
            label: magic.kind === 'known' ? 'Spells Known' : 'Spells Prepared',
            value: magic.count === null ? '—' : String(magic.count),
            note: row.level < magic.startsAt ? `from level ${magic.startsAt}` : '',
        },
    ]
}

function addClass() {
    rows.value.push({ key: nextKey++, class_id: null, subclass_id: null, level: 1, isNew: true })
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
                <li v-for="(row, i) in rows" :key="row.key" class="flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 first:pt-0">
                    <div class="min-w-40 flex-1">
                        <!-- A saved class is text; only a new row still has to choose one. The starting
                             class is changed in the Character Record. -->
                        <p v-if="!row.isNew" class="font-tavern text-xl leading-tight text-ink">
                            {{ i === 0 ? character.character_class.name : ruleOf(row)?.name }}
                        </p>
                        <SearchSelect
                            v-else :id="`class-${row.key}`" :model-value="row.class_id" :options="classOptions(row)" placeholder="Choose a class…" aria-label="Class"
                            :invalid="missingClass && row.class_id === null" @update:model-value="pickClass(row, $event)"
                        />
                        <p v-if="missingClass && row.class_id === null" class="text-sm text-maroon" role="alert">Pick a class, or remove this row.</p>
                        <p class="flex gap-3 text-xs text-almond">
                            <span v-if="ruleOf(row)">{{ subclassName(row) }}</span>
                            <button v-if="editable && i > 0" type="button" class="text-maroon underline hover:text-leather"
                                :aria-label="`Remove ${ruleOf(row)?.name ?? 'this class'}`" @click="removeRow(row)">Remove</button>
                        </p>
                    </div>

                    <!-- Fixed widths where there is room, so the numbers of all classes line up. -->
                    <dl class="grid grid-cols-[auto_auto_auto] gap-x-3 sm:grid-cols-[3.5rem_6rem_6.5rem]">
                        <div v-for="f in facts(row)" :key="f.label">
                            <dt class="font-playfair text-xs font-bold text-maroon">{{ f.label }}</dt>
                            <dd class="font-tavern text-lg leading-tight text-ink">
                                {{ f.value }} <span v-if="f.note" class="font-sans text-xs text-almond">{{ f.note }}</span>
                            </dd>
                        </div>
                    </dl>

                    <LevelStepper
                        v-if="editable" v-model="row.level" compact :label="`${ruleOf(row)?.name ?? 'New class'} level`"
                        :max="row.level + MAX_LEVEL - total"
                    />
                </li>
            </ul>

            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-paper-edge pt-2">
                <p class="font-playfair text-sm font-bold text-maroon">
                    Character level <span class="ms-1 font-tavern text-lg leading-none text-ink">{{ total }}</span>
                    <span v-if="total !== character.level" class="ms-2 font-sans text-xs font-normal text-almond">was {{ character.level }}</span>
                </p>
                <GlyphButton
                    v-if="editable" label="Multi-class" size="sm" intent="secondary" icon="crossed-swords" phoneIcon
                    :title="MULTICLASS_ENABLED ? undefined : 'Multiclassing is turned off for now'"
                    :disabled="!MULTICLASS_ENABLED || total >= MAX_LEVEL || !classes.length" @click="addClass"
                />
            </div>

            <FormActions v-if="changed" label="Save Levels" :saving="saving" :message="problem" @cancel="reset" />
        </form>
    </SheetPanel>
</template>
