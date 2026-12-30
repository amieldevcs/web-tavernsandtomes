<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  faHandHolding, faPen, faShieldHalved, faTrash, faWandMagicSparkles, faWineBottle, faXmark,
} from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import TomeActions, { type TomeAction } from '@/components/tome/TomeActions.vue'
import EditItemDialog from './EditItemDialog.vue'
import ItemCard from './ItemCard.vue'
import { moveItem, setAttuned, setSlot, useUp } from '@/api/inventory'
import { useItemRemoval } from '@/composables/useItemRemoval'
import { parseApiError } from '@/lib/error'
import { SLOT_INFO, isUsable } from '@/lib/items'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { OwnedItem, Slot } from '@/types/inventory'

// The card of an owned item with what you can do to it, as icons. An action that needs an answer
// (equip where? give to whom?) asks it in a popup.
//   canWear   = its player or a manager: equip, attune, use
//   canManage = admin, story writer, DM: give, edit, remove
// Selling is done on the session page, so it's in the log.
const props = defineProps<{ item: OwnedItem; canWear: boolean; canManage: boolean; owner?: string }>()
const emit = defineEmits<{ changed: [] }>()

const store = useInventoryStore()
const toast = useToastStore()
const remove = useItemRemoval(() => emit('changed'))

const asking = ref<'equip' | 'give' | null>(null)
const askOpen = computed({ get: () => !!asking.value, set: (v) => { if (!v) asking.value = null } })
const editing = ref(false)
const quantity = ref(1)
const saving = ref(false)
const error = ref('')
watch(() => props.item.id, () => { asking.value = null; error.value = '' })

const others = computed(() => [
  { id: null as number | null, name: 'Party inventory', picture: null as string | null },
  ...store.characters.map((c) => ({ id: c.id as number | null, name: c.name, picture: c.picture_url })),
].filter((o) => o.id !== props.item.character_id))

async function run(action: () => Promise<unknown>, message: string) {
  if (saving.value) return
  saving.value = true
  error.value = ''
  const { name } = props.item
  try {
    await action()
    toast.success(message, name)
    asking.value = null
    emit('changed')
  } catch (e) {
    const { message: text, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? text
  } finally {
    saving.value = false
  }
}

const id = () => props.item.id
// Taking it off ends the attunement too (Inventory::unequip).
const equip = (slot: Slot | null) => run(() => setSlot(id(), slot), slot ? 'Equipped' : props.item.is_attuned ? 'Put away, attunement ended' : 'Put away')
const give = (to: number | null) => run(() => moveItem(id(), to, Number(quantity.value)), 'Handed over')

function ask(what: 'equip' | 'give') {
  error.value = ''
  quantity.value = 1
  asking.value = what
  if (!store.data) store.load() // on the character sheet nobody loaded the party yet
}

const groups = computed(() => {
  const i = props.item
  const worn = props.canWear && i.character_id !== null
  const use: TomeAction[] = [
    ...(worn && i.is_equipped ? [{ key: 'unequip', label: 'Unequip', icon: faXmark, color: 'orange' as const, run: () => equip(null) }] : []),
    // One place it can go: nothing to ask.
    ...(worn && !i.is_equipped && i.slots.length
      ? [{ key: 'equip', label: 'Equip', icon: faShieldHalved, color: 'shine' as const, run: () => (i.slots.length === 1 ? equip(i.slots[0]!) : ask('equip')) }] : []),
    ...(worn && (i.requires_attunement || i.is_attuned) ? [{
      key: 'attune', label: i.is_attuned ? 'End attunement' : 'Attune', icon: faWandMagicSparkles, color: 'blue' as const, active: i.is_attuned,
      run: () => run(() => setAttuned(id(), !i.is_attuned), i.is_attuned ? 'Attunement ended' : 'Attuned'),
    }] : []),
    ...(props.canWear && isUsable(i) ? [{ key: 'use', label: 'Use one', icon: faWineBottle, color: 'green' as const, run: () => run(() => useUp(id()), 'Used') }] : []),
  ]
  const manage: TomeAction[] = props.canManage ? [
    { key: 'give', label: 'Give to…', icon: faHandHolding, color: 'purple', run: () => ask('give') },
    { key: 'edit', label: 'Edit', icon: faPen, color: 'cyan', run: () => (editing.value = true) },
    { key: 'remove', label: 'Remove', icon: faTrash, color: 'red', run: () => remove(i) },
  ] : []
  return [{ label: 'Use this item', actions: use }, { label: 'Manage this item', actions: manage }].filter((g) => g.actions.length)
})
</script>

<template>
  <ItemCard :item="item" :owner="owner">
    <TomeActions :groups="groups" :disabled="saving" />
    <p v-if="error && !asking" class="tome-error text-center" role="alert">{{ error }}</p>

    <TavernDialog v-model:open="askOpen" :title="asking === 'give' ? 'Give to' : 'Equip where?'" size="sm">
      <div v-if="asking === 'equip'" class="grid gap-2">
        <ArcaneButton v-for="slot in item.slots" :key="slot" :label="SLOT_INFO[slot].label" :icon="SLOT_INFO[slot].icon" :disabled="saving" @click="equip(slot)" />
      </div>
      <div v-else class="grid gap-2">
        <div v-if="item.quantity > 1" class="mb-2">
          <label for="give-quantity" class="tome-label">How many (of {{ item.quantity }})</label>
          <input id="give-quantity" v-model="quantity" type="number" min="1" :max="item.quantity" class="tome-input" />
        </div>
        <ArcaneButton
          v-for="o in others" :key="o.id ?? 'party'" :label="o.name" :icon="o.id === null ? 'double-team' : 'helmet'" :arcane-color="o.id === null ? 'shine' : 'purple'"
          :disabled="saving" @click="give(o.id)"
        >
          <template v-if="o.picture" #icon><img :src="o.picture" alt="" class="rounded-full object-cover" /></template>
        </ArcaneButton>
      </div>
      <p v-if="error" class="tome-error mt-3" role="alert">{{ error }}</p>
    </TavernDialog>
    <EditItemDialog v-if="canManage" v-model:open="editing" :item="item" @changed="emit('changed')" />
  </ItemCard>
</template>
