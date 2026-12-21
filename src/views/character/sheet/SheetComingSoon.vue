<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import { PARTY_SHEET_SECTIONS, SHEET_SECTIONS } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// Stand-in for the sections that aren't designed yet (equipment, tool proficiencies).
// Every section receives the character; declared so Vue doesn't put it on the DOM.
defineProps<{ character: CharacterSheet }>()

const route = useRoute()
const title = computed(() => [...SHEET_SECTIONS, ...PARTY_SHEET_SECTIONS].find((s) => s.route === route.name)?.label ?? '')
</script>

<template>
    <div class="min-h-80">
        <SheetHeading :title="title" eyebrow="A page still unwritten" />
        <p class="text-center text-sm text-almond">This section is coming later.</p>
    </div>
</template>
