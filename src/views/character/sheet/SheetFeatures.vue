<script setup lang="ts">
import { computed } from 'vue'
import FeatureTable from '@/components/characters/sheet/FeatureTable.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import { classNames } from '@/lib/characterSheet'
import type { CharacterSheet, ClassFeature } from '@/types/character'

// Section 4: what the race and the class (up to the character's level) give.
const props = defineProps<{ character: CharacterSheet }>()

// "Level 2", and for a multiclassed character which class: "Paladin level 2". Subclass features
// also name the subclass.
function note(f: ClassFeature): string {
    const several = props.character.classes.length > 1
    const level = several ? `${f.class_name} level ${f.level}` : `Level ${f.level}`
    if (f.source === 'class') return level
    return `${level}, ${props.character.classes.find((k) => k.name === f.class_name)?.subclass?.name}`
}

const classRows = computed(() =>
    props.character.class_features.map((f) => ({
        name: f.name,
        note: note(f),
        description: f.description,
    })),
)
</script>

<template>
    <SheetHeading title="Traits & Features" eyebrow="Gifts of blood and training" />

    <div class="grid gap-6">
        <SheetPanel :title="`Racial Traits: ${character.race.name}`" icon="dragon">
            <FeatureTable v-if="character.race_traits.length" :rows="character.race_traits" caption="Racial traits" />
            <p v-else class="text-center text-sm text-almond">The rules data has no traits for this race yet.</p>
        </SheetPanel>

        <SheetPanel :title="`Class Features: ${classNames(character)}`" icon="crossed-swords">
            <FeatureTable v-if="classRows.length" :rows="classRows" caption="Class features" />
            <p v-else class="text-center text-sm text-almond">The rules data has no features for this class yet.</p>
        </SheetPanel>
    </div>
</template>
