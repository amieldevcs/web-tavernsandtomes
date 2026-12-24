<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import SheetPanel from './SheetPanel.vue'
import StartingItemsForm from './StartingItemsForm.vue'
import { equipItem } from '@/api/characters'
import { useSheetEditable, useSheetEditor } from '@/composables/useSheetEditor'
import type { CharacterItem, CharacterSheet } from '@/types/character'

// Everything the character owns, in groups. Weapons, armor and accessories can be equipped;
// equipped armor counts in the Armor Class.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const { saving, errors, message, save } = useSheetEditor()
const choosing = ref(false)

const groups = computed(() => [
    { title: 'Weapons', kind: 'weapon' },
    { title: 'Armor & Shields', kind: 'armor' },
    { title: 'Accessories', kind: 'accessory' },
    { title: 'Other', kind: 'other' },
].map((g) => ({ ...g, items: props.character.items.filter((i) => i.kind === g.kind) })).filter((g) => g.items.length))

// Taking only gold (2024) also counts as having chosen.
const hasNothing = computed(() => !props.character.items.length && !props.character.gold)
const problem = computed(() => Object.values(errors.value)[0]?.[0] ?? message.value)

// "1d8 slashing · Versatile" or "AC 16 · Strength 13 · Stealth disadvantage"
function facts(i: CharacterItem): string {
    if (i.weapon) {
        const damage = i.weapon.damage_dice && [i.weapon.damage_dice, i.weapon.damage_type?.toLowerCase()].filter(Boolean).join(' ')
        return [damage, ...i.weapon.properties].filter(Boolean).join(' · ')
    }
    if (i.armor) {
        return [
            i.category === 'shield' ? `AC +${i.armor.base_ac}` : `AC ${i.armor.base_ac}`,
            i.armor.strength_required && `Strength ${i.armor.strength_required}`,
            i.armor.stealth_disadvantage && 'Stealth disadvantage',
        ].filter(Boolean).join(' · ')
    }
    return ''
}

function toggle(i: CharacterItem) {
    save(() => equipItem(props.character.id, i.id, !i.is_equipped), i.is_equipped ? `${i.name} put away` : `${i.name} equipped`)
}
</script>

<template>
    <SheetPanel title="Items" icon="ammo-bag">
        <StartingItemsForm v-if="choosing" :character="character" @done="choosing = false" />
        <div v-else-if="hasNothing" class="py-4 text-center text-sm text-almond">
            <p>{{ character.character_name }} doesn't own anything yet.</p>
            <div v-if="editable" class="mt-3 flex justify-center">
                <GlyphButton label="Choose Starting Items" size="sm" intent="secondary" icon="ammo-bag" @click="choosing = true" />
            </div>
        </div>

        <template v-else>
            <p class="mb-3 text-right font-bold text-ink">{{ character.gold }} gold</p>
            <p v-if="problem" class="mb-3 text-sm text-maroon" role="alert">{{ problem }}</p>
            <section v-for="g in groups" :key="g.kind" class="mb-5 last:mb-0" :aria-label="g.title">
                <h4 class="font-playfair font-bold text-maroon">{{ g.title }}</h4>
                <ul :class="g.kind === 'other' ? 'grid gap-x-8 md:grid-cols-2' : ''">
                    <li v-for="i in g.items" :key="i.id" class="flex items-center justify-between gap-4 border-b border-paper-edge py-2">
                        <div class="min-w-0">
                            <p class="font-tavern text-lg leading-tight text-ink">
                                {{ i.name }}<span v-if="i.quantity > 1" class="text-almond"> × {{ i.quantity }}</span>
                            </p>
                            <p v-if="facts(i)" class="text-xs text-almond">{{ facts(i) }}</p>
                            <p v-if="i.is_proficient === false" class="text-xs font-bold text-maroon">Not proficient</p>
                        </div>
                        <button
                            v-if="editable && i.kind !== 'other'" type="button" :disabled="saving" :aria-pressed="i.is_equipped"
                            :aria-label="`${i.name}: ${i.is_equipped ? 'equipped' : 'not equipped'}`"
                            class="shrink-0 rounded border-2 px-3 py-1 text-sm font-bold transition-colors disabled:opacity-60"
                            :class="i.is_equipped ? 'border-gold bg-leather text-cream' : 'border-paper-edge text-almond hover:border-gold'"
                            @click="toggle(i)"
                        >
                            {{ i.is_equipped ? 'Equipped' : 'Equip' }}
                        </button>
                        <span v-else-if="i.is_equipped" class="shrink-0 text-sm font-bold text-almond">Equipped</span>
                    </li>
                </ul>
            </section>
        </template>
    </SheetPanel>
</template>
