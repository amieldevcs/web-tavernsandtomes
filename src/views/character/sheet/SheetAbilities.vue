<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import AbilitiesForm from '@/components/characters/sheet/AbilitiesForm.vue'
import AbilityBlock from '@/components/characters/sheet/AbilityBlock.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import { useSheetEditable } from '@/composables/useSheetEditor'
import { ABILITIES, abilityModifier, formatModifier } from '@/lib/abilities'
import { classNames, hitDice, passivePerception, unarmoredArmorClass } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// Section 2: abilities in one column, combat numbers in the other. Scores, saving throws and skills
// can be edited. The vitals can't: proficiency follows the level, passive perception the skill, and
// armor class will come from the equipped items.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const editing = ref(false)

const stats = computed(() => {
    const c = props.character
    return [
        { label: 'Armor Class', value: String(unarmoredArmorClass(c)), note: 'Unarmored' },
        { label: 'Speed', value: c.speed === null ? '—' : String(c.speed), note: 'Feet' },
        { label: 'Hit Die', value: [...new Set(c.classes.map((k) => `d${k.hit_die}`))].join('/'), note: classNames(c) },
        { label: 'Proficiency', value: formatModifier(c.proficiency_bonus), note: 'Bonus' },
        { label: 'Perception', value: String(passivePerception(c)), note: 'Passive' },
    ]
})

const conModifier = computed(() => formatModifier(abilityModifier(props.character.abilities.con)))
</script>

<template>
    <SheetHeading title="Abilities & Skills" eyebrow="Body, mind and spirit" />

    <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SheetPanel title="Abilities" icon="muscle-up">
            <AbilitiesForm v-if="editing" :character="character" @done="editing = false" />
            <template v-else>
                <div v-if="editable" class="flex justify-end">
                    <GlyphButton label="Edit Abilities" size="sm" intent="secondary" icon="quill-ink" @click="editing = true" />
                </div>
                <div class="divide-y divide-paper-edge">
                    <AbilityBlock v-for="a in ABILITIES" :key="a.key" :character="character" :ability="a" />
                </div>
            </template>
        </SheetPanel>

        <div class="grid min-w-0 gap-6">
            <SheetPanel title="Vitals" icon="shield">
                <!-- 6-column grid: three stats on the first row, two wider ones on the second -->
                <dl class="grid grid-cols-6 gap-3">
                    <div
                        v-for="(s, i) in stats" :key="s.label"
                        class="flex flex-col items-center border border-paper-edge bg-cream/60 px-1 py-3 text-center"
                        :class="i < 3 ? 'col-span-2' : 'col-span-3'"
                    >
                        <dt class="font-playfair text-xs font-bold text-maroon sm:text-sm">{{ s.label }}</dt>
                        <dd class="font-tavern leading-tight text-ink" :class="s.value.length > 4 ? 'text-xl leading-9' : 'text-3xl'">{{ s.value }}</dd>
                        <dd class="text-xs text-almond">{{ s.note }}</dd>
                    </div>
                </dl>
            </SheetPanel>

            <!-- Empty on purpose: the counter itself is designed later. -->
            <SheetPanel title="Hit Points" icon="hearts">
                <div class="min-h-32"></div>
            </SheetPanel>

            <SheetPanel title="Hit Dice" icon="perspective-dice-random">
                <div class="text-center">
                    <p class="font-tavern text-3xl leading-tight text-ink">{{ hitDice(character) }}</p>
                    <p class="text-sm text-almond">Each die spent on a short rest heals its roll {{ conModifier }}.</p>
                </div>
            </SheetPanel>
        </div>
    </div>
</template>
