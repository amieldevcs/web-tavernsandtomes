<script setup lang="ts">
import { computed } from 'vue'
import { ABILITY_COLORS, PROFICIENCY_MULTIPLIER, SKILLS, abilityModifier, formatModifier } from '@/lib/abilities'
import BonusTip from './BonusTip.vue'
import ChangedNumber from './ChangedNumber.vue'
import Tooltip from '@/components/common/Tooltip.vue'
import { saveLevel, saveParts, scoreParts, skillLevel, skillParts } from '@/lib/characterSheet'
import { formula, idleBonuses, total, withoutBonuses, type BonusPart } from '@/lib/itemBonuses'
import type { AbilityKey, CharacterSheet } from '@/types/character'

// One ability, laid out like the Skills step of character creation: the gold-framed score on
// the left, its saving throw and skills with their roll bonus on the right. Read-only here.
// On phones the score and the saving throw each get a row of their own, above the smaller skills.
const props = defineProps<{ character: CharacterSheet; ability: { key: AbilityKey; label: string } }>()

const color = computed(() => ABILITY_COLORS[props.ability.key])
const scoreMadeOf = computed(() => scoreParts(props.character, props.ability.key))
const score = computed(() => total(scoreMadeOf.value))

const rows = computed(() => {
    const c = props.character
    const own = withoutBonuses(c)
    const row = (key: string, label: string, level: ReturnType<typeof saveLevel>, parts: BonusPart[], ownParts: BonusPart[], targets: string[]) => ({
        key, label, level, isSave: key === 'save', now: total(parts), own: total(ownParts), how: formula(parts), idle: idleBonuses(c, targets),
    })
    return [
        row('save', 'Saving Throw', saveLevel(c, props.ability.key), saveParts(c, props.ability.key), saveParts(own, props.ability.key), ['saving_throws']),
        ...SKILLS.filter((s) => s.ability === props.ability.key)
            .map((s) => row(s.key, s.label, skillLevel(c, s.key), skillParts(c, s.key), skillParts(own, s.key), [s.key, 'ability_checks'])),
    ]
})

const LEVEL_LABEL = { none: '', proficient: 'Proficient', expert: 'Expert' } as const
</script>

<template>
    <section class="flex items-start gap-4 py-4 max-md:flex-col max-md:gap-1.5 max-md:py-2.5" :aria-label="ability.label">
        <div class="ability-frame flex size-28 shrink-0 flex-col items-center justify-center p-3 max-md:h-auto max-md:w-full max-md:flex-row max-md:gap-3 max-md:py-2">
            <span class="font-tavern text-sm font-bold tracking-wider uppercase" :style="{ color }" :title="ability.label">{{ ability.key }}</span>
            <!-- z-1: over the frame -->
            <Tooltip class="z-1 cursor-help font-tavern text-3xl leading-tight text-ink max-md:text-xl">
                <ChangedNumber :text="score" :now="score" :own="character.abilities[ability.key]" />
                <template #tip><BonusTip :how="formula(scoreMadeOf)" :idle="idleBonuses(character, [ability.key])" /></template>
            </Tooltip>
            <span class="text-sm font-bold italic" :style="{ color }" :title="`${ability.label} modifier`">{{ formatModifier(abilityModifier(score)) }}</span>
        </div>

        <ul class="min-w-0 flex-1 text-sm max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-x-2.5 max-md:text-xs md:divide-y md:divide-paper-edge/40">
            <li v-for="r in rows" :key="r.key" class="flex items-center gap-2 py-1.5 max-md:gap-1 max-md:py-0.5" :class="{ 'max-md:col-span-2': r.isSave }">
                <!-- Skills have two pips: one filled = proficient, both = expert. Saving throws have
                     one: 5e has no expertise in saves. w-6 = two pips, so the names line up. -->
                <span aria-hidden="true" class="flex w-6 shrink-0 gap-1 max-md:w-5" :style="{ color }">
                    <span
                        v-for="n in (r.isSave ? 1 : 2)" :key="n"
                        class="size-2.5 rotate-45 border border-current max-md:size-2"
                        :class="{ 'bg-current': n <= PROFICIENCY_MULTIPLIER[r.level] }"
                    ></span>
                </span>
                <span class="min-w-0 flex-1" :class="{ 'font-tavern font-bold max-md:text-sm': r.isSave }" :style="{ color }">{{ r.label }}</span>
                <!-- On phones the pips say it; the word stays for screen readers -->
                <span v-if="LEVEL_LABEL[r.level]" class="text-xs text-almond max-md:sr-only">{{ LEVEL_LABEL[r.level] }}</span>
                <!-- pe-2.5: room for the arrow of a changed number, on every row so they line up -->
                <Tooltip class="w-11 shrink-0 pe-2.5 cursor-help text-right text-base font-bold text-ink max-md:text-sm tabular-nums">
                    <ChangedNumber :text="formatModifier(r.now)" :now="r.now" :own="r.own" />
                    <template #tip><BonusTip :how="r.how" :idle="r.idle" /></template>
                </Tooltip>
            </li>
        </ul>
    </section>
</template>

<style scoped>
/* Same gold frame as in character creation (CharacterSkillsStep.vue explains the layering). */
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

/* Phones: the card is a wide strip. As a 9-slice border the corners keep their shape there; as a
   background they would be stretched. */
@media (max-width: 743.98px) {
    .ability-frame::after {
        border: 16px solid transparent;
        border-image: url('../../../assets/app/ability-frame.svg') 24 / 16px stretch;
        background: none;
    }
}
</style>
