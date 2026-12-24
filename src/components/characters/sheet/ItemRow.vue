<script setup lang="ts">
import { computed } from 'vue'
import type { CharacterItem } from '@/types/character'

// One owned item: name, its numbers, and the button to put it on or take it off.
const props = defineProps<{ item: CharacterItem; editable: boolean; saving: boolean }>()
const emit = defineEmits<{ toggle: [] }>()

// "1d8 slashing · Versatile" or "AC 16 · Strength 13 · Stealth disadvantage"
const facts = computed(() => {
    const { weapon, armor, category } = props.item
    if (weapon) {
        const damage = weapon.damage_dice && [weapon.damage_dice, weapon.damage_type?.toLowerCase()].filter(Boolean).join(' ')
        return [damage, ...weapon.properties].filter(Boolean).join(' · ')
    }
    if (armor) {
        return [
            category === 'shield' ? `AC +${armor.base_ac}` : `AC ${armor.base_ac}`,
            armor.strength_required && `Strength ${armor.strength_required}`,
            armor.stealth_disadvantage && 'Stealth disadvantage',
        ].filter(Boolean).join(' · ')
    }
    return ''
})
</script>

<template>
    <li class="flex items-center justify-between gap-4 border-b border-paper-edge py-2">
        <div class="min-w-0">
            <p class="font-tavern text-lg leading-tight text-ink">
                {{ item.name }}<span v-if="item.quantity > 1" class="text-almond"> × {{ item.quantity }}</span>
            </p>
            <p v-if="facts" class="text-xs text-almond">{{ facts }}</p>
            <p v-if="item.is_proficient === false" class="text-xs font-bold text-maroon">Not proficient</p>
        </div>
        <button
            v-if="editable && item.kind !== 'other'" type="button" :disabled="saving"
            :aria-label="`${item.is_equipped ? 'Unequip' : 'Equip'} ${item.name}`"
            class="shrink-0 rounded border-2 border-paper-edge px-3 py-1 text-sm font-bold text-almond transition-colors hover:border-gold disabled:opacity-60"
            @click="emit('toggle')"
        >
            {{ item.is_equipped ? 'Unequip' : 'Equip' }}
        </button>
    </li>
</template>
