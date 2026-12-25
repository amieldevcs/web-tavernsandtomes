<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  faHandHolding, faPen, faShieldHalved, faTrash, faWandMagicSparkles, faWineBottle, faXmark,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import EditItemDialog from './EditItemDialog.vue'
import ItemCard from './ItemCard.vue'
import { moveItem, setAttuned, setSlot, useUp } from '@/api/inventory'
import { useItemRemoval } from '@/composables/useItemRemoval'
import { parseApiError } from '@/lib/error'
import type { ArcaneColor } from '@/lib/intent'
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

interface Action { key: string; label: string; icon: IconDefinition; color: ArcaneColor; run: () => unknown }
const groups = computed<Action[][]>(() => {
  const i = props.item
  const worn = props.canWear && i.character_id !== null
  return [
    [
      ...(worn && i.is_equipped ? [{ key: 'unequip', label: 'Unequip', icon: faXmark, color: 'orange' as const, run: () => equip(null) }] : []),
      // One place it can go: nothing to ask.
      ...(worn && !i.is_equipped && i.slots.length
        ? [{ key: 'equip', label: 'Equip', icon: faShieldHalved, color: 'shine' as const, run: () => (i.slots.length === 1 ? equip(i.slots[0]!) : ask('equip')) }] : []),
      ...(worn && (i.requires_attunement || i.is_attuned) ? [{
        key: 'attune', label: i.is_attuned ? 'End attunement' : 'Attune', icon: faWandMagicSparkles, color: 'blue' as const,
        run: () => run(() => setAttuned(id(), !i.is_attuned), i.is_attuned ? 'Attunement ended' : 'Attuned'),
      }] : []),
      ...(props.canWear && isUsable(i) ? [{ key: 'use', label: 'Use one', icon: faWineBottle, color: 'green' as const, run: () => run(() => useUp(id()), 'Used') }] : []),
    ],
    props.canManage ? [
      { key: 'give', label: 'Give to…', icon: faHandHolding, color: 'purple', run: () => ask('give') },
      { key: 'edit', label: 'Edit', icon: faPen, color: 'cyan', run: () => (editing.value = true) },
      { key: 'remove', label: 'Remove', icon: faTrash, color: 'red', run: () => remove(i) },
    ] : [],
  ].filter((g) => g.length) as Action[][]
})
</script>

<template>
  <ItemCard :item="item" :owner="owner">
    <div v-if="groups.length" class="actions">
      <div v-for="(group, n) in groups" :key="n" class="group" role="group" :aria-label="n === 0 && canWear ? 'Use this item' : 'Manage this item'">
        <span v-for="a in group" :key="a.key" class="action">
          <ArcaneButton
            label="" size="sm" :icon="a.icon" icon-type="fontawesome" :arcane-color="a.color" :aria-label="a.label" :disabled="saving"
            :active="a.key === 'attune' && item.is_attuned" @click="a.run()"
          />
          <span class="tip" aria-hidden="true">{{ a.label }}</span>
        </span>
      </div>
    </div>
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

<style scoped>
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem 0; }
.group { display: flex; gap: 0.4rem; padding: 0 0.8rem; }
.group + .group { border-left: 1px solid #ca901166; }
.action { position: relative; }
.tip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  z-index: 3;
  border: 1px solid var(--color-gold);
  border-radius: 3px;
  background: var(--color-leather);
  padding: 0.1rem 0.5rem;
  color: var(--color-cream);
  font-family: var(--font-tavern);
  font-size: 0.85rem;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0.15s;
}
.action:hover .tip, .action:focus-within .tip { opacity: 1; }
</style>
