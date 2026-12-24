<script setup lang="ts">
import { computed } from 'vue'
import SheetPanel from './SheetPanel.vue'
import type { CharacterSheet } from '@/types/character'

// The armor, shields and weapons the character is trained with, and what gives each one.
const props = defineProps<{ character: CharacterSheet }>()

const groups = computed(() => [
    { title: 'Armor & Shields', none: 'No armor or shields.', list: props.character.equipment_proficiencies.armor },
    { title: 'Weapons', none: 'No weapons.', list: props.character.equipment_proficiencies.weapons },
])
</script>

<template>
    <SheetPanel title="Armor & Weapons" icon="crossed-swords">
        <div class="grid gap-x-8 gap-y-5 md:grid-cols-2">
            <section v-for="g in groups" :key="g.title" :aria-label="g.title">
                <h4 class="font-playfair font-bold text-maroon">{{ g.title }}</h4>
                <ul v-if="g.list.length">
                    <li v-for="p in g.list" :key="p.key" class="flex items-baseline justify-between gap-4 border-b border-paper-edge py-2">
                        <span class="font-tavern text-lg leading-tight text-ink">{{ p.name }}</span>
                        <span class="text-right text-xs text-almond">{{ p.sources.join(', ') }}</span>
                    </li>
                </ul>
                <p v-else class="py-2 text-sm text-almond">{{ g.none }}</p>
            </section>
        </div>
    </SheetPanel>
</template>
