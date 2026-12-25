<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import RpgIcon from '@/components/common/RpgIcon.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import Tooltip from '@/components/common/Tooltip.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import AddItemDialog from './AddItemDialog.vue'
import CoinPurse from './CoinPurse.vue'
import EquippedTip from './EquippedTip.vue'
import GameIcon from './GameIcon.vue'
import ItemPanel from './ItemPanel.vue'
import ItemPicture from './ItemPicture.vue'
import ItemRow from './ItemRow.vue'
import MoneyDialog from './MoneyDialog.vue'
import { setSlot } from '@/api/inventory'
import { SLOT_INFO, bonusLines, countAttuned, countMagical, isPotion, isTwoHanded, itemClass, totalQuantity } from '@/lib/items'
import { useItemRemoval } from '@/composables/useItemRemoval'
import { useSessionAccess } from '@/composables/useSessionAccess'
import { useCampaignStore } from '@/stores/campaign'
import { useToastStore } from '@/stores/toast'
import type { ItemLimits, OwnedItem, Slot } from '@/types/inventory'

// Everything one character has: what they wear, the potion pouch, the bag and their own gold.
// On the character sheet and in the inventory; whoever shows it reloads on `changed`.
const props = defineProps<{
  character: { id: number; name: string; money_cp: number; image: string | null }
  items: (OwnedItem & { is_proficient?: boolean | null })[]
  limits: ItemLimits
  isMine: boolean // the viewer's own character
}>()
const emit = defineEmits<{ changed: [] }>()

// Admin, story writer and DM. Whether somebody is a story writer is in the members list.
const { canWrite: canManage } = useSessionAccess()
onMounted(() => useCampaignStore().loadMembers())
const canWear = computed(() => props.isMine || canManage.value)

const worn = computed(() => props.items.filter((i) => i.is_equipped))
const bag = computed(() => props.items.filter((i) => !i.is_equipped))
const pouch = computed(() => bag.value.filter(isPotion))
const groups = computed(() => [
  { title: 'Weapons', items: bag.value.filter((i) => i.kind === 'weapon') },
  { title: 'Armour & Shields', items: bag.value.filter((i) => i.kind === 'armor') },
  { title: 'Accessories', items: bag.value.filter((i) => i.kind === 'accessory') },
  { title: 'Everything Else', items: bag.value.filter((i) => i.kind === 'other' && !isPotion(i)) },
].filter((g) => g.items.length))

const attuned = computed(() => countAttuned(props.items))
const overAttuned = computed(() => attuned.value > props.limits.attunement)

// ---- The slots ------------------------------------------------------------------------------

interface Cell { key: string; slot: Slot; item: OwnedItem | null; ghost?: boolean }

function cells(slot: Slot): Cell[] {
  // Two potions of one kind are one row with quantity 2, but they fill two places.
  const items = worn.value.filter((i) => i.slot === slot).flatMap((i) => Array<OwnedItem>(i.quantity).fill(i))
  const twoHander = slot === 'left_hand' ? worn.value.find((i) => i.slot === 'right_hand' && isTwoHanded(i)) : undefined
  if (twoHander) return [{ key: slot, slot, item: twoHander, ghost: true }]
  // Never fewer cells than items, should the limit ever be lowered.
  return Array.from({ length: Math.max(props.limits.slots[slot], items.length) }, (_, i) => ({ key: `${slot}-${i}`, slot, item: items[i] ?? null }))
}
const left = computed(() => (['head', 'amulet', 'cloak', 'armor', 'hands'] as const).flatMap(cells))
const right = computed(() => (['belt', 'boots', 'ring'] as const).flatMap(cells))
const hands = computed(() => (['right_hand', 'left_hand'] as const).flatMap(cells))
const utility = computed(() => cells('utility'))
const belt = computed(() => cells('potion'))

const cellLabel = (c: Cell) => (c.item ? `${SLOT_INFO[c.slot].label}: ${c.item.name}${c.ghost ? ' (two-handed)' : ''}` : `${SLOT_INFO[c.slot].label}: empty`)

// ---- Dialogs --------------------------------------------------------------------------------

const openedId = ref<number | null>(null)
// From the list, so the card shows the new state after a change, and closes when the item is gone.
const opened = computed(() => props.items.find((i) => i.id === openedId.value) ?? null)
const cardOpen = computed({ get: () => !!opened.value, set: (v) => { if (!v) openedId.value = null } })

const filling = ref<Slot | null>(null)
const fillOpen = computed({ get: () => !!filling.value, set: (v) => { if (!v) filling.value = null } })
const fits = computed(() => bag.value.filter((i) => filling.value && i.slots.includes(filling.value)))

function click(c: Cell) {
  if (c.item) openedId.value = c.item.id
  else if (canWear.value) filling.value = c.slot
}

const remove = useItemRemoval(() => emit('changed'))
const adding = ref(false)
const money = ref(false)
const toast = useToastStore()
const saving = ref(false)
async function fill(item: OwnedItem) {
  if (saving.value) return
  saving.value = true
  try {
    await setSlot(item.id, filling.value)
    toast.success('Equipped', item.name)
    emit('changed')
  } catch (e) {
    toast.apiError(`Could not equip ${item.name}`, e)
  } finally {
    filling.value = null
    saving.value = false
  }
}
</script>

<template>
  <SheetPanel title="Equipped" icon="knight-helmet">
    <div class="mb-4 flex flex-wrap justify-center gap-2 text-sm font-bold">
      <span class="counter">Magical items worn <b>{{ countMagical(items) }}</b></span>
      <Tooltip :text="`The rules allow ${limits.attunement} attuned items at a time`" :disabled="!overAttuned">
        <span class="counter" :class="{ over: overAttuned }" :tabindex="overAttuned ? 0 : undefined">
          Attuned <b>{{ attuned }}/{{ limits.attunement }}</b>
          <span v-if="overAttuned" class="sr-only">Over the limit of the rules</span>
        </span>
      </Tooltip>
    </div>

    <div class="doll">
      <template v-for="(group, name) in { left, right, hands, utility, belt }" :key="name">
        <div :class="['cells', name]">
          <p v-if="name === 'utility' || name === 'belt'" class="caption">{{ name === 'belt' ? 'Belt potions' : 'Utility' }}</p>
          <div v-for="c in group" :key="c.key" class="cell-line">
            <Tooltip>
              <button
                type="button" class="cell" :class="[c.item ? itemClass(c.item) : 'empty', { ghost: c.ghost, attuned: c.item?.is_attuned && !c.ghost }]"
                :aria-label="cellLabel(c)" :disabled="!c.item && !canWear" @click="click(c)"
              >
                <ItemPicture v-if="c.item" :item="c.item" class="size-full" />
                <GameIcon v-else :name="SLOT_INFO[c.slot].icon" class="text-2xl" />
              </button>
              <template #tip>
                <EquippedTip v-if="c.item" :item="c.item" />
                <template v-else>{{ SLOT_INFO[c.slot].label }}: empty</template>
              </template>
            </Tooltip>
            <!-- Beside the cell on wide screens: name and what it gives. -->
            <span v-if="name === 'left' || name === 'right' || name === 'hands'" class="cell-text">
              <span class="block text-xs text-almond">{{ SLOT_INFO[c.slot].label }}</span>
              <span class="block leading-tight font-bold wrap-anywhere text-ink">{{ c.item?.name ?? '—' }}</span>
              <span v-if="c.item && bonusLines(c.item).length" class="block text-xs text-maroon">{{ bonusLines(c.item).join(', ') }}</span>
              <span v-if="c.item?.is_attuned" class="block text-xs font-bold text-[#0c5d77]">Attuned</span>
            </span>
          </div>
        </div>
      </template>
      <div class="figure" aria-hidden="true">
        <img v-if="character.image" :src="character.image" alt="" />
        <RpgIcon v-else name="player" class="text-[9rem] text-paper-edge/50" />
      </div>
    </div>
  </SheetPanel>

  <SheetPanel title="Potion Pouch" icon="potion">
    <p class="mb-2 text-center text-sm font-bold text-almond">{{ totalQuantity(pouch) }} of {{ limits.potion_pouch }} potions</p>
    <div v-if="pouch.length" class="grid gap-2 md:grid-cols-2">
      <ItemRow v-for="i in pouch" :key="i.id" :item="i" compact :removable="canManage" @open="openedId = i.id" @remove="remove(i)" />
    </div>
    <p v-else class="py-2 text-center text-sm text-almond">No potions in the pouch.</p>
  </SheetPanel>

  <SheetPanel title="Inventory" icon="ammo-bag">
    <CoinPurse :copper="character.money_cp" :title="`${character.name}'s Gold`" class="mb-4">
      <ArcaneButton v-if="canWear" size="sm" label="Spend or receive" icon="gold-bar" @click="money = true" />
    </CoinPurse>
    <section v-for="g in groups" :key="g.title" class="mb-5 last:mb-0" :aria-label="g.title">
      <h4 class="mb-1.5 font-playfair font-bold text-maroon">{{ g.title }}</h4>
      <div class="grid gap-2 md:grid-cols-2">
        <ItemRow
          v-for="i in g.items" :key="i.id" :item="i" compact :warning="'is_proficient' in i && i.is_proficient === false ? 'Not proficient' : undefined"
          :removable="canManage" @open="openedId = i.id" @remove="remove(i)"
        />
      </div>
    </section>
    <p v-if="!groups.length" class="py-4 text-center text-sm text-almond">The bag is empty.</p>
    <div v-if="canManage" class="mt-4 flex justify-center">
      <ArcaneButton size="sm" label="Add an item" icon="health-increase" @click="adding = true" />
    </div>
  </SheetPanel>

  <TavernDialog v-model:open="cardOpen" title="Item" size="sm">
    <ItemPanel v-if="opened" :item="opened" :can-wear="canWear" :can-manage="canManage" @changed="emit('changed')" />
  </TavernDialog>
  <TavernDialog v-model:open="fillOpen" :title="filling ? SLOT_INFO[filling].label : ''" size="sm">
    <div v-if="fits.length" class="grid gap-2"><ItemRow v-for="i in fits" :key="i.id" :item="i" compact @open="fill(i)" /></div>
    <p v-else class="py-4 text-center text-sm">Nothing in the bag goes here.</p>
  </TavernDialog>
  <AddItemDialog v-if="canManage" v-model:open="adding" :owner="character.id" @added="emit('changed')" />
  <MoneyDialog v-if="canWear" v-model:open="money" :owner="character.id" :only-owner="!canManage" @changed="emit('changed')" />
</template>

<style scoped>
.counter {
  display: inline-flex;
  gap: 0.5rem;
  border: 1px solid var(--color-paper-edge);
  border-radius: 4px;
  background: #fff6;
  padding: 0.2rem 0.75rem;
  color: var(--color-leather);
}
.counter.over {
  border-color: #b3261e;
  background: #b3261e;
  color: #fff;
}

.doll {
  display: grid;
  grid-template: 'left figure right' auto 'hands hands hands' auto 'utility utility belt' auto / 1fr minmax(8rem, 15rem) 1fr;
  gap: 1rem;
}
.left { grid-area: left; }
.right { grid-area: right; }
.hands { grid-area: hands; }
.utility { grid-area: utility; }
.belt { grid-area: belt; }
.figure {
  grid-area: figure;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--color-paper-edge);
  border-radius: 6px;
  background: radial-gradient(#fff8, #a7835533);
}
.figure img { width: 100%; height: 100%; max-height: 26rem; object-fit: cover; object-position: top; }

.cells { display: flex; flex-direction: column; gap: 0.6rem; }
.hands, .utility, .belt { flex-flow: row wrap; justify-content: center; }
.hands { gap: 0.6rem 2rem; }
.caption { width: 100%; text-align: center; font-family: var(--font-playfair); font-weight: 700; color: var(--color-maroon); }
.cell-line { display: flex; min-width: 0; align-items: center; gap: 0.6rem; }
.right .cell-line { flex-direction: row-reverse; text-align: right; }
.cell-text { min-width: 0; }

.cell {
  position: relative;
  display: grid;
  flex: none;
  width: 3.6rem;
  height: 3.6rem;
  place-items: center;
  border-radius: 5px;
  cursor: pointer;
  transition: box-shadow 0.18s;
}
.cell.empty {
  border: 1.5px dashed var(--color-paper-edge);
  background: #3e271914;
  color: #a78355b0;
}
.cell:disabled { cursor: default; }
.cell:hover:not(:disabled) { box-shadow: 0 0 5px var(--rarity, var(--color-gold)), 0 0 16px color-mix(in srgb, var(--rarity, var(--color-gold)) 55%, transparent); }
.cell:focus-visible { outline: 2px solid var(--color-maroon); outline-offset: 2px; }
.cell.ghost { opacity: 0.45; }

/* Attuned: the bond glows and a light keeps running around the frame. */
.cell.attuned { animation: attuned-pulse 2.8s ease-in-out infinite alternate; }
.cell.attuned::before,
.cell.attuned::after {
  content: '';
  position: absolute;
  inset: -4px;
  z-index: 1;
  border-radius: 8px;
  pointer-events: none;
}
.cell.attuned::before {
  padding: 2.5px;
  background: conic-gradient(from var(--attuned-angle), transparent 0 10%, var(--color-blue) 22%, #fff 27%, var(--rarity) 34%, transparent 50% 60%, var(--color-blue) 72%, #fff 77%, var(--rarity) 84%, transparent 98%);
  /* Only the ring: the middle is cut out. */
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  animation: attuned-turn 4s linear infinite;
}
.cell.attuned::after {
  inset: 2px;
  background:
    radial-gradient(circle at 22% 78%, #fff 0 1px, transparent 2px), radial-gradient(circle at 78% 30%, var(--color-blue) 0 1.2px, transparent 2.2px),
    radial-gradient(circle at 60% 88%, #fff 0 0.8px, transparent 1.8px), radial-gradient(circle at 30% 24%, var(--color-shine) 0 1px, transparent 2px);
  animation: attuned-sparks 2.2s ease-in-out infinite alternate;
}
@keyframes attuned-turn { to { --attuned-angle: 360deg; } }
@keyframes attuned-pulse {
  from { box-shadow: 0 0 5px #51d8fe88, 0 0 10px #51d8fe44; }
  to { box-shadow: 0 0 9px #51d8fecc, 0 0 24px color-mix(in srgb, var(--rarity) 70%, transparent); }
}
@keyframes attuned-sparks {
  from { opacity: 0.15; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(-3px); }
}
@media (prefers-reduced-motion: reduce) {
  .cell.attuned { box-shadow: 0 0 8px #51d8fecc, 0 0 18px #51d8fe66; }
  .cell.attuned, .cell.attuned::before, .cell.attuned::after { animation: none; }
}

@media (max-width: 640px) {
  .doll { grid-template: 'left right' auto 'hands hands' auto 'utility utility' auto 'belt belt' auto / 1fr 1fr; }
  .figure { display: none; }
}
</style>
