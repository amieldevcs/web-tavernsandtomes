<script setup lang="ts">
import { computed } from 'vue'
import { ABILITY_COLORS, PROFICIENCY_MULTIPLIER, SKILLS, abilityModifier, checkBonus, formatModifier } from '@/lib/abilities'
import { saveLevel, skillLevel } from '@/lib/characterSheet'
import type { AbilityKey, CharacterSheet } from '@/types/character'

// One ability, laid out like the Skills step of character creation: the gold-framed score on
// the left, its saving throw and skills with their roll bonus on the right. Read-only here.
// On phones the score gets a row of its own, above the smaller rolls.
const props = defineProps<{ character: CharacterSheet; ability: { key: AbilityKey; label: string } }>()

const color = computed(() => ABILITY_COLORS[props.ability.key])
const score = computed(() => props.character.abilities[props.ability.key])

const rows = computed(() => {
    const c = props.character
    const row = (key: string, label: string, level: ReturnType<typeof saveLevel>) => ({
        key, label, level, isSave: key === 'save', bonus: formatModifier(checkBonus(score.value, level, c.proficiency_bonus)),
    })
    return [
        row('save', 'Saving Throw', saveLevel(c, props.ability.key)),
        ...SKILLS.filter((s) => s.ability === props.ability.key).map((s) => row(s.key, s.label, skillLevel(c, s.key))),
    ]
})

const LEVEL_LABEL = { none: '', proficient: 'Proficient', expert: 'Expert' } as const
</script>

<template>
    <section class="flex items-start gap-4 py-4 max-md:flex-col max-md:gap-1.5 max-md:py-2.5" :aria-label="ability.label">
        <div class="ability-frame flex size-28 shrink-0 flex-col items-center justify-center p-3 max-md:h-auto max-md:w-full max-md:flex-row max-md:gap-3 max-md:py-0.5">
            <span class="font-tavern text-sm font-bold tracking-wider uppercase" :style="{ color }" :title="ability.label">{{ ability.key }}</span>
            <span class="font-tavern text-3xl leading-tight text-ink max-md:text-xl">{{ score }}</span>
            <span class="text-sm font-bold italic" :style="{ color }" :title="`${ability.label} modifier`">{{ formatModifier(abilityModifier(score)) }}</span>
        </div>

        <ul class="min-w-0 flex-1 text-sm max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-x-2.5 max-md:text-xs md:divide-y md:divide-paper-edge/40">
            <li v-for="r in rows" :key="r.key" class="flex items-center gap-2 py-1.5 max-md:gap-1 max-md:py-0.5">
                <!-- Skills have two pips: one filled = proficient, both = expert. Saving throws have
                     one: 5e has no expertise in saves. w-6 = two pips, so the names line up. -->
                <span aria-hidden="true" class="flex w-6 shrink-0 gap-1 max-md:w-5" :style="{ color }">
                    <span
                        v-for="n in (r.isSave ? 1 : 2)" :key="n"
                        class="size-2.5 rotate-45 border border-current max-md:size-2"
                        :class="{ 'bg-current': n <= PROFICIENCY_MULTIPLIER[r.level] }"
                    ></span>
                </span>
                <span class="min-w-0 flex-1" :class="{ 'font-tavern font-bold max-md:whitespace-nowrap': r.isSave }" :style="{ color }">{{ r.label }}</span>
                <!-- On phones the pips say it; the word stays for screen readers -->
                <span class="text-xs text-almond max-md:sr-only">{{ LEVEL_LABEL[r.level] }}</span>
                <span class="w-9 shrink-0 text-right text-base font-bold max-md:w-7 max-md:text-sm text-ink tabular-nums">{{ r.bonus }}</span>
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

/* Phones: a flat strip. The frame's corners would be stretched. */
@media (max-width: 767.98px) {
    .ability-frame {
        border: 1px solid var(--color-paper-edge);
        border-radius: 4px;
        background: #fff6;
    }
    .ability-frame::after { display: none; }
}
</style>
