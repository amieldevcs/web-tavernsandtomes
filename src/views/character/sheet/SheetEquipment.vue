<script setup lang="ts">
import EquipmentProficienciesPanel from '@/components/characters/sheet/EquipmentProficienciesPanel.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import type { CharacterSheet } from '@/types/character'

// Section 3: what the character can use well.
defineProps<{ character: CharacterSheet }>()
</script>

<template>
    <SheetHeading title="Equipment & Inventory" eyebrow="Steel, leather and coin" />

    <EquipmentProficienciesPanel :character="character" />
</template>
