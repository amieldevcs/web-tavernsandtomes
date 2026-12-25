<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPen, faRightLeft } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import Tooltip from '@/components/common/Tooltip.vue'
import CharacterPortrait from '@/components/characters/sheet/CharacterPortrait.vue'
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
import {
  RARITY_LABELS, SLOT_INFO, SORT_LIST, countAttuned, countMagical, emptyFilters, filterItems, isPotion, isTwoHanded, itemClass, sameStack, totalQuantity,
} from '@/lib/items'
import { useItemRemoval } from '@/composables/useItemRemoval'
import { useSessionAccess } from '@/composables/useSessionAccess'
import { useCampaignStore } from '@/stores/campaign'
import { useToastStore } from '@/stores/toast'
import { RARITIES, type ItemLimits, type OwnedItem, type Slot } from '@/types/inventory'

// Everything one character has, in three columns: their picture, what they wear, and what they
// carry (potion pouch, gold and bag).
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
const filters = ref(emptyFilters())
const isFiltered = computed(() => !!filters.value.search.trim() || !!filters.value.rarity)
const shown = computed(() => filterItems(bag.value.filter((i) => !isPotion(i)), filters.value))
const groups = computed(() => [
  { title: 'Weapons', items: shown.value.filter((i) => i.kind === 'weapon') },
  { title: 'Armour & Shields', items: shown.value.filter((i) => i.kind === 'armor') },
  { title: 'Accessories', items: shown.value.filter((i) => i.kind === 'accessory') },
  { title: 'Everything Else', items: shown.value.filter((i) => i.kind === 'other') },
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
const sections = computed(() => [
  { key: 'armour', title: 'Armour', cells: (['head', 'cloak', 'armor', 'hands', 'belt', 'boots'] as const).flatMap(cells) },
  { key: 'weapons', title: 'Weapons', cells: (['right_hand', 'left_hand'] as const).flatMap(cells) },
  { key: 'utility', title: SLOT_INFO.utility.label, cells: cells('utility') },
  { key: 'jewelry', title: 'Accessories', cells: (['amulet', 'ring'] as const).flatMap(cells) },
  { key: 'potions', title: 'Belt Potions', cells: cells('potion') },
])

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

// Takes a weapon from Utility/Offhand in the right hand, and puts the one that was there in the
// place that came free. That one goes through the bag, where it may join a stack: then one of
// that stack is taken. What can't go in Utility (a shield) stays in the bag.
async function swapWeapon(item: OwnedItem) {
  if (saving.value) return
  saving.value = true
  const old = worn.value.find((i) => i.slot === 'right_hand')
  const stack = old && bag.value.find((i) => sameStack(i, old))
  try {
    await setSlot(item.id, 'right_hand')
    if (old?.slots.includes('utility')) await setSlot(stack?.id ?? old.id, 'utility')
    toast.success('Weapon in hand', item.name)
  } catch (e) {
    toast.apiError('Could not swap the weapons', e)
  } finally {
    emit('changed') // also after an error: the first half may have worked
    saving.value = false
  }
}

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
  <div class="gear">
    <div class="columns">
      <!-- 1. Who -->
      <div class="who">
        <CharacterPortrait :src="character.image" :name="character.name" />
        <SheetPanel title="Magic" icon="crystal-wand">
          <div class="grid gap-2 text-sm font-bold">
            <span class="counter">Magical items <b>{{ countMagical(items) }}</b></span>
            <Tooltip class="grid" :text="`The rules allow ${limits.attunement} attuned items at a time`" :disabled="!overAttuned">
              <span class="counter" :class="{ over: overAttuned }" :tabindex="overAttuned ? 0 : undefined">
                Attuned <b>{{ attuned }}/{{ limits.attunement }}</b>
                <span v-if="overAttuned" class="sr-only">Over the limit of the rules</span>
              </span>
            </Tooltip>
          </div>
        </SheetPanel>
      </div>

      <!-- 2. What they wear -->
      <SheetPanel title="Equipped" icon="knight-helmet">
        <section v-for="s in sections" :key="s.key" :class="['mb-4 last:mb-0', s.key]" :aria-label="s.title">
          <h4 class="caption">{{ s.title }}</h4>
          <div class="cells">
            <div v-for="c in s.cells" :key="c.key" class="cell-line">
              <div class="relative flex-none">
              <Tooltip>
                <button
                  type="button" class="cell" :class="[c.item ? itemClass(c.item) : 'empty', { ghost: c.ghost, attuned: c.item?.is_attuned && !c.ghost }]"
                  :aria-label="cellLabel(c)" :disabled="!c.item && !canWear" @click="click(c)"
                >
                  <ItemPicture v-if="c.item" :item="c.item" class="size-full" />
                  <GameIcon v-else :name="SLOT_INFO[c.slot].icon" class="text-xl" />
                </button>
                <template #tip>
                  <EquippedTip v-if="c.item" :item="c.item" />
                  <template v-else>{{ SLOT_INFO[c.slot].label }}: empty</template>
                </template>
              </Tooltip>
              <button
                v-if="canWear && c.slot === 'utility' && c.item?.kind === 'weapon'" type="button" class="swap on-cell" :disabled="saving"
                :aria-label="`Swap ${c.item.name} with the weapon in the right hand`" title="Swap with the weapon in the right hand" @click="swapWeapon(c.item)"
              ><FontAwesomeIcon :icon="faRightLeft" /></button>
              </div>
              <span class="min-w-0 flex-1">
                <span class="block text-xs leading-tight text-almond">{{ SLOT_INFO[c.slot].label.replace('/', '/\u200b') }}</span>
                <span class="block text-[13px] leading-tight font-bold wrap-break-word" :class="c.item ? [itemClass(c.item), 'text-(--rarity-ink)'] : 'text-ink'">{{ c.item?.name ?? '—' }}</span>
              </span>
            </div>
          </div>
        </section>
      </SheetPanel>

      <!-- 3. What they carry. As high as the other columns; the lists scroll. -->
      <div class="carried">
        <div class="carried-inner">
          <SheetPanel title="Potion Pouch" icon="potion" class="flex-none">
            <p class="mb-2 text-center text-sm font-bold text-almond">{{ totalQuantity(pouch) }} of {{ limits.potion_pouch }} potions</p>
            <div v-if="pouch.length" class="scroll max-h-44" tabindex="0" role="group" aria-label="Potions">
              <ItemRow v-for="i in pouch" :key="i.id" :item="i" compact :removable="canManage" @open="openedId = i.id" @remove="remove(i)" />
            </div>
            <p v-else class="py-2 text-center text-sm text-almond">No potions in the pouch.</p>
          </SheetPanel>

          <SheetPanel title="Inventory" icon="ammo-bag" class="bag">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <ArcaneButton v-if="canManage" size="sm" label="Add item" icon="health-increase" @click="adding = true" />
              <CoinPurse bare :copper="character.money_cp" :title="`${character.name}'s Gold`" class="ms-auto">
                <button v-if="canWear" type="button" class="swap" aria-label="Spend or receive gold" title="Spend or receive gold" aria-haspopup="dialog" @click="money = true">
                  <FontAwesomeIcon :icon="faPen" />
                </button>
              </CoinPurse>
            </div>
            <div class="mb-3 grid grid-cols-2 gap-2">
              <input v-model="filters.search" type="search" aria-label="Search the inventory" placeholder="Search…" class="tome-input col-span-2" />
              <select v-model="filters.rarity" aria-label="Rarity" class="tome-input">
                <option value="">Every rarity</option><option v-for="x in RARITIES" :key="x" :value="x">{{ RARITY_LABELS[x] }}</option>
              </select>
              <select v-model="filters.sort" aria-label="Order by" class="tome-input">
                <option v-for="[key, label] in SORT_LIST" :key="key" :value="key">{{ label }}</option>
              </select>
            </div>

            <div class="scroll bag-list" tabindex="0" role="group" aria-label="Items">
              <section v-for="g in groups" :key="g.title" class="mb-3 last:mb-0" :aria-label="g.title">
                <h4 class="mb-1.5 font-playfair font-bold text-maroon">{{ g.title }}</h4>
                <div class="grid gap-2">
                  <ItemRow
                    v-for="i in g.items" :key="i.id" :item="i" compact :warning="'is_proficient' in i && i.is_proficient === false ? 'Not proficient' : undefined"
                    :removable="canManage" @open="openedId = i.id" @remove="remove(i)"
                  />
                </div>
              </section>
              <p v-if="!groups.length" class="py-4 text-center text-sm text-almond">{{ isFiltered ? 'Nothing matches.' : 'The bag is empty.' }}</p>
            </div>
          </SheetPanel>
        </div>
      </div>
    </div>
  </div>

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
/* The columns follow the room this has, not the window: the character sheet is narrower than the
   inventory page. */
.gear { container-type: inline-size; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
.who { display: grid; align-content: start; gap: 1.5rem; }
.who > :first-child { max-width: 15rem; }
.carried-inner { display: flex; flex-direction: column; gap: 1.5rem; }
.scroll { display: grid; align-content: start; gap: 0.5rem; overflow-y: auto; padding: 3px; }
.scroll:focus-visible { outline: 2px solid var(--color-maroon); }
.bag-list { max-height: 34rem; }

@container (min-width: 40rem) {
  .columns { grid-template-columns: 12rem minmax(0, 1fr); }
  .carried { grid-column: 1 / -1; }
}
@container (min-width: 54rem) {
  .columns { grid-template-columns: 11rem minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.25rem; }
  .carried { position: relative; grid-column: auto; min-height: 44rem; }
  /* Taken out of the layout, so a full bag scrolls instead of stretching the page. */
  .carried-inner { position: absolute; inset: 0; }
  .bag { display: flex; min-height: 0; flex: 1; flex-direction: column; }
  .bag-list { min-height: 0; max-height: none; flex: 1; }
}

.counter {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  border: 1px solid var(--color-paper-edge);
  border-radius: 4px;
  background: #fff6;
  padding: 0.3rem 0.5rem;
  font-size: 0.8rem;
  white-space: nowrap;
  color: var(--color-leather);
}
.counter.over {
  border-color: #b3261e;
  background: #b3261e;
  color: #fff;
}

.caption { margin-bottom: 0.5rem; border-bottom: 1px solid var(--color-paper-edge); font-family: var(--font-playfair); font-weight: 700; color: var(--color-maroon); }
.cells { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.7rem 0.6rem; }
.cell-line { display: flex; min-width: 0; align-items: center; gap: 0.5rem; }

/* A small icon button on parchment: swap a weapon, change the gold. */
.swap {
  display: grid;
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  border: 1px solid var(--color-gold);
  border-radius: 4px;
  background: var(--color-leather);
  color: var(--color-shine);
  font-size: 0.75rem;
  cursor: pointer;
}
/* Over the corner of the picture, so it takes no room from the name. */
.on-cell { position: absolute; right: -0.3rem; bottom: -0.45rem; z-index: 2; width: 1.6rem; height: 1.6rem; font-size: 0.7rem; }
.swap:hover:not(:disabled) { box-shadow: 0 0 8px var(--color-gold); }
.swap:focus-visible { outline: 2px solid var(--color-maroon); outline-offset: 2px; }
.swap:disabled { opacity: 0.6; }

.cell {
  position: relative;
  display: grid;
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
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

@container (min-width: 70rem) {
  .cell { width: 3.1rem; height: 3.1rem; }
  .cell-line { gap: 0.7rem; }
  .columns { grid-template-columns: 16rem minmax(0, 1.1fr) minmax(0, 1fr); gap: 1.5rem; }
}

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
</style>
