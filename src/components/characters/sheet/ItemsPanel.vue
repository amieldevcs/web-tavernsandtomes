<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import ItemRow from './ItemRow.vue'
import SheetPanel from './SheetPanel.vue'
import StartingItemsForm from './StartingItemsForm.vue'
import { equipItem } from '@/api/characters'
import { useSheetEditable, useSheetEditor } from '@/composables/useSheetEditor'
import type { CharacterItem, CharacterSheet } from '@/types/character'

// Everything the character owns, in two panels: what is equipped, and the inventory with the
// rest. Equipping moves an item from one to the other; equipped armor counts in the Armor Class.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const { saving, errors, message, save } = useSheetEditor()
const choosing = ref(false)

const equipped = computed(() => props.character.items.filter((i) => i.is_equipped))
const carried = computed(() => props.character.items.filter((i) => !i.is_equipped))
const groups = computed(() => [
    { title: 'Weapons', kind: 'weapon' },
    { title: 'Armor & Shields', kind: 'armor' },
    { title: 'Accessories', kind: 'accessory' },
    { title: 'Other', kind: 'other' },
].map((g) => ({ ...g, items: carried.value.filter((i) => i.kind === g.kind) })).filter((g) => g.items.length))

// Taking only gold (2024) also counts as having chosen.
const hasNothing = computed(() => !props.character.items.length && !props.character.gold)
const problem = computed(() => Object.values(errors.value)[0]?.[0] ?? message.value)

function toggle(i: CharacterItem) {
    save(() => equipItem(props.character.id, i.id, !i.is_equipped), i.is_equipped ? `${i.name} put away` : `${i.name} equipped`)
}
</script>

<template>
    <SheetPanel title="Equipped" icon="shield">
        <p v-if="problem" class="mb-3 text-sm text-maroon" role="alert">{{ problem }}</p>
        <ul v-if="equipped.length" class="grid gap-x-8 md:grid-cols-2">
            <ItemRow v-for="i in equipped" :key="i.id" :item="i" :editable="editable" :saving="saving" @toggle="toggle(i)" />
        </ul>
        <p v-else class="py-4 text-center text-sm text-almond">Nothing equipped.</p>
    </SheetPanel>

    <SheetPanel title="Inventory" icon="ammo-bag">
        <StartingItemsForm v-if="choosing" :character="character" @done="choosing = false" />
        <div v-else-if="hasNothing" class="py-4 text-center text-sm text-almond">
            <p>{{ character.character_name }} doesn't own anything yet.</p>
            <div v-if="editable" class="mt-3 flex justify-center">
                <GlyphButton label="Choose Starting Items" size="sm" intent="secondary" icon="ammo-bag" @click="choosing = true" />
            </div>
        </div>

        <template v-else>
            <p class="mb-3 text-right font-bold text-ink">{{ character.gold }} gold</p>
            <section v-for="g in groups" :key="g.kind" class="mb-5 last:mb-0" :aria-label="g.title">
                <h4 class="font-playfair font-bold text-maroon">{{ g.title }}</h4>
                <ul class="grid gap-x-8 md:grid-cols-2">
                    <ItemRow v-for="i in g.items" :key="i.id" :item="i" :editable="editable" :saving="saving" @toggle="toggle(i)" />
                </ul>
            </section>
            <p v-if="!groups.length" class="py-4 text-center text-sm text-almond">The inventory is empty.</p>
        </template>
    </SheetPanel>
</template>
