<script setup lang="ts">
import { computed, watch } from 'vue'
import { CATEGORY_LABELS, SLOT_INFO } from '@/lib/items'
import { canChooseSlot, isArmorCategory, isWeaponCategory, type EquipmentForm } from '@/lib/itemForm'
import { useInventoryStore } from '@/stores/inventory'
import type { Slot } from '@/types/inventory'

// What kind of equipment an item is: its type, where it's worn, and the numbers of a weapon or
// armor. Only the fields, for a grid of the form around it.
const form = defineModel<EquipmentForm>({ required: true })
// isMagicType: "Flame Tongue" takes its type, place and numbers from the weapon it's on.
defineProps<{ id: string; isMagicType?: boolean }>()

const store = useInventoryStore()
const WORN: Slot[] = ['head', 'amulet', 'cloak', 'armor', 'hands', 'belt', 'boots']

const isWeapon = computed(() => isWeaponCategory(form.value.category))
const isArmor = computed(() => isArmorCategory(form.value.category))

// A shield ADDS 2, armor IS 10 or more: swap the usual number along, but never one somebody typed.
watch(() => form.value.category, (now, before) => {
  const usual = (category: string) => (category === 'shield' ? 2 : 10)
  if (form.value.armor.base_ac === usual(before)) form.value.armor.base_ac = usual(now)
})
</script>

<template>
  <div>
    <label :for="`${id}-category`" class="tome-label">Type</label>
    <select :id="`${id}-category`" v-model="form.category" :disabled="isMagicType" class="tome-input disabled:opacity-60">
      <option v-for="(label, key) in CATEGORY_LABELS" :key="key" :value="key">{{ label }}</option>
    </select>
  </div>
  <div v-if="!isMagicType && canChooseSlot(form.category)">
    <label :for="`${id}-slot`" class="tome-label">Worn on</label>
    <select :id="`${id}-slot`" v-model="form.equip_slot" class="tome-input" title="Automatic goes by the tags and the name: a “boots” tag, or “Boots of Speed”">
      <option :value="null">Automatic (by tag or name)</option>
      <option v-for="slot in WORN" :key="slot" :value="slot">{{ SLOT_INFO[slot].label }}</option>
    </select>
  </div>

  <template v-if="isWeapon && !isMagicType">
    <div>
      <label :for="`${id}-damage`" class="tome-label">Damage</label>
      <input :id="`${id}-damage`" v-model="form.weapon.damage_dice" type="text" maxlength="20" placeholder="1d8" class="tome-input" />
    </div>
    <div>
      <label :for="`${id}-damage2`" class="tome-label">In two hands</label>
      <input :id="`${id}-damage2`" v-model="form.weapon.two_handed_damage_dice" type="text" maxlength="20" placeholder="1d10" class="tome-input" />
    </div>
    <div>
      <label :for="`${id}-damage-type`" class="tome-label">Damage type</label>
      <select :id="`${id}-damage-type`" v-model="form.weapon.damage_type" class="tome-input">
        <option value="">None</option>
        <option v-for="t in store.damageTypes" :key="t" :value="t">{{ t }}</option>
      </select>
    </div>
    <div>
      <label :for="`${id}-class`" class="tome-label">Training</label>
      <select :id="`${id}-class`" v-model="form.weapon.weapon_class" class="tome-input"><option value="simple">Simple</option><option value="martial">Martial</option></select>
    </div>
    <div>
      <label :for="`${id}-range-type`" class="tome-label">Kind</label>
      <select :id="`${id}-range-type`" v-model="form.weapon.range_type" class="tome-input"><option value="melee">Melee</option><option value="ranged">Ranged</option></select>
    </div>
    <div>
      <label :for="`${id}-range`" class="tome-label">Range (ft)</label>
      <input :id="`${id}-range`" v-model="form.weapon.range_normal" type="number" min="0" class="tome-input" />
    </div>
    <div>
      <label :for="`${id}-range-long`" class="tome-label">Long range (ft)</label>
      <input :id="`${id}-range-long`" v-model="form.weapon.range_long" type="number" min="0" class="tome-input" />
    </div>
  </template>

  <template v-if="isArmor && !isMagicType">
    <div>
      <label :for="`${id}-ac`" class="tome-label">{{ form.category === 'shield' ? 'Adds to AC' : 'Armor Class' }}</label>
      <input :id="`${id}-ac`" v-model="form.armor.base_ac" type="number" min="0" max="30" class="tome-input" />
    </div>
    <div>
      <label :for="`${id}-dex`" class="tome-label">DEX counts up to</label>
      <input :id="`${id}-dex`" v-model="form.armor.max_dex_bonus" type="number" min="0" max="10" placeholder="No limit" class="tome-input" />
    </div>
    <div>
      <label :for="`${id}-str`" class="tome-label">Strength needed</label>
      <input :id="`${id}-str`" v-model="form.armor.strength_required" type="number" min="0" max="30" class="tome-input" />
    </div>
    <label class="flex items-end gap-2 pb-2 text-sm"><input v-model="form.armor.stealth_disadvantage" type="checkbox" class="accent-gold" /> Stealth disadvantage</label>
  </template>
</template>
