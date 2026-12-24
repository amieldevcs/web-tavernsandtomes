<script setup lang="ts">
import ItemsPanel from '@/components/characters/sheet/ItemsPanel.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import type { CharacterSheet } from '@/types/character'

// Section 3: what the character has equipped and carries.
defineProps<{ character: CharacterSheet }>()
</script>

<template>
    <SheetHeading title="Equipment & Inventory" eyebrow="Steel, leather and coin" />

    <div class="grid min-w-0 gap-6">
        <ItemsPanel :character="character" />
    </div>
</template>
