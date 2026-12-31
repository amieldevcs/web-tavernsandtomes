<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import Tooltip from '@/components/common/Tooltip.vue'
import PageActions from '@/components/common/PageActions.vue'
import AbilitiesForm from '@/components/characters/sheet/AbilitiesForm.vue'
import AbilityBlock from '@/components/characters/sheet/AbilityBlock.vue'
import BonusTip from '@/components/characters/sheet/BonusTip.vue'
import ChangedNumber from '@/components/characters/sheet/ChangedNumber.vue'
import HitPointsPanel from '@/components/characters/sheet/HitPointsPanel.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import { useSheetEditable } from '@/composables/useSheetEditor'
import { ABILITIES, formatModifier } from '@/lib/abilities'
import { armorClass, classNames, hitDice, initiativeParts, modifierOf, passivePerceptionParts, proficiencyParts, speedParts } from '@/lib/characterSheet'
import { formula, idleBonuses, total, withoutBonuses } from '@/lib/itemBonuses'
import { reveal } from '@/lib/reveal'
import type { PageAction } from '@/types/pageAction'
import type { CharacterSheet } from '@/types/character'

// Section 2: abilities in one column, combat numbers in the other. Scores, saving throws and skills
// can be edited. The vitals can't: proficiency follows the level, initiative the dexterity, passive perception the skill, and
// armor class the equipped items.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const editing = ref(false)

// The round button on phones. Not over an open form.
const isPhone = useIsPhone()
const abilitiesPanel = ref<InstanceType<typeof SheetPanel> | null>(null)
const hitPoints = ref<InstanceType<typeof HitPointsPanel> | null>(null)
const actions = computed<PageAction[]>(() => (editable.value && !editing.value ? [
    { label: 'Edit Abilities', icon: 'quill-ink', onClick: () => { editing.value = true; reveal(abilitiesPanel.value) } },
    ...(hitPoints.value?.canEdit ? [{ label: 'Edit Hit Points', icon: 'health', intent: 'danger' as const, onClick: () => { hitPoints.value?.edit(); reveal(hitPoints.value) } }] : []),
] : []))

const stats = computed(() => {
    const c = props.character
    const own = withoutBonuses(c)
    const ac = armorClass(c)
    const initiative = initiativeParts(c)
    const speed = speedParts(c)
    const proficiency = proficiencyParts(c)
    const perception = passivePerceptionParts(c)
    return [
        { label: 'Armor Class', value: String(ac.value), now: ac.value, own: armorClass(own).value, note: '', how: formula(ac.parts), targets: ['ac', 'base_ac'] },
        { label: 'Initiative', value: formatModifier(total(initiative)), now: total(initiative), own: total(initiativeParts(own)), note: '', how: formula(initiative), targets: ['ability_checks'] },
        { label: 'Speed', value: speed ? String(total(speed)) : '—', now: total(speed ?? []), own: total(speedParts(own) ?? []), note: 'Feet', how: speed ? formula(speed) : 'No speed known for this race', targets: ['speed'] },
        { label: 'Hit Die', value: [...new Set(c.classes.map((k) => `d${k.hit_die}`))].join('/'), now: 0, own: 0, note: classNames(c), how: c.classes.map((k) => `${k.name} ${k.level} (d${k.hit_die})`).join(' + '), targets: [] },
        { label: 'Proficiency', value: formatModifier(total(proficiency)), now: total(proficiency), own: total(proficiencyParts(own)), note: 'Bonus', how: formula(proficiency), targets: ['proficiency_bonus'] },
        { label: 'Perception', value: String(total(perception)), now: total(perception), own: total(passivePerceptionParts(own)), note: 'Passive', how: formula(perception), targets: ['perception', 'ability_checks'] },
    ].map((s) => ({ ...s, idle: idleBonuses(c, s.targets) }))
})

const conModifier = computed(() => formatModifier(modifierOf(props.character, 'con')))
</script>

<template>
    <PageActions v-if="isPhone" :actions="actions" />
    <SheetHeading title="Abilities & Skills" eyebrow="Body, mind and spirit" />

    <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <SheetPanel ref="abilitiesPanel" title="Abilities" icon="muscle-up">
            <AbilitiesForm v-if="editing" :character="character" @done="editing = false" />
            <template v-else>
                <div v-if="editable" class="flex justify-end">
                    <GlyphButton label="Edit Abilities" size="sm" intent="secondary" icon="quill-ink" phoneIcon @click="editing = true" />
                </div>
                <div class="divide-y divide-paper-edge">
                    <AbilityBlock v-for="a in ABILITIES" :key="a.key" :character="character" :ability="a" />
                </div>
            </template>
        </SheetPanel>

        <div class="grid min-w-0 gap-6">
            <SheetPanel title="Vitals" icon="shield">
                <ul class="grid grid-cols-3 gap-3">
                    <li v-for="s in stats" :key="s.label" class="grid">
                        <!-- tabindex: the tooltip also opens with the keyboard. -->
                        <Tooltip
                            tabindex="0"
                            class="flex cursor-help flex-col items-center border border-paper-edge bg-cream/60 px-1 py-3 text-center hover:border-gold focus-visible:outline-2 focus-visible:outline-gold"
                        >
                            <span class="font-playfair text-xs font-bold text-maroon sm:text-sm">{{ s.label }}</span>
                            <span class="font-tavern leading-tight text-ink" :class="s.value.length > 4 ? 'text-xl leading-9' : 'text-3xl'"><ChangedNumber :text="s.value" :now="s.now" :own="s.own" /></span>
                            <span v-if="s.note" class="text-xs text-almond">{{ s.note }}</span>
                            <template #tip><BonusTip :how="s.how" :idle="s.idle" /></template>
                        </Tooltip>
                    </li>
                </ul>
            </SheetPanel>

            <HitPointsPanel ref="hitPoints" :character="character" />

            <SheetPanel title="Hit Dice" icon="perspective-dice-random">
                <div class="text-center">
                    <p class="font-tavern text-3xl leading-tight text-ink">{{ hitDice(character) }}</p>
                    <p class="text-sm text-almond">Each die spent on a short rest heals its roll {{ conModifier }}.</p>
                </div>
            </SheetPanel>
        </div>
    </div>
</template>
