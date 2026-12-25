<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import CharacterGear from '@/components/inventory/CharacterGear.vue'
import SheetPanel from './SheetPanel.vue'
import StartingItemsForm from './StartingItemsForm.vue'
import { fetchCharacterSheet } from '@/api/characters'
import { useSheetEditable, useSheetReload } from '@/composables/useSheetEditor'
import type { CharacterSheet } from '@/types/character'

// Everything the character owns. A character with nothing first chooses their starting items.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const reload = useSheetReload(() => fetchCharacterSheet(props.character.id))
const choosing = ref(false)

// Taking only gold (2024) also counts as having chosen.
const hasNothing = computed(() => !props.character.items.length && !props.character.money_cp)
</script>

<template>
  <SheetPanel v-if="choosing || (hasNothing && editable)" title="Starting Items" icon="ammo-bag">
    <StartingItemsForm v-if="choosing" :character="character" @done="choosing = false" />
    <div v-else class="py-4 text-center text-sm text-almond">
      <p>{{ character.character_name }} doesn't own anything yet.</p>
      <div class="mt-3 flex justify-center">
        <GlyphButton label="Choose Starting Items" size="sm" intent="secondary" icon="ammo-bag" @click="choosing = true" />
      </div>
    </div>
  </SheetPanel>

  <CharacterGear
    v-if="!choosing" :character="{ id: character.id, name: character.character_name, money_cp: character.money_cp, image: character.character_image_url }"
    :items="character.items" :limits="character.item_limits" :is-mine="editable" @changed="reload"
  />
</template>
