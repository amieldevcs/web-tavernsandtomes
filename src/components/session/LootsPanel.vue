<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faPencil, faTrash } from '@fortawesome/free-solid-svg-icons'
import { RouterLink } from 'vue-router'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import EditLootDialog from './EditLootDialog.vue'
import LootItemDialog from './LootItemDialog.vue'
import QuickGoldDialog from './QuickGoldDialog.vue'
import CoinPurse from '@/components/inventory/CoinPurse.vue'
import ItemPicker from '@/components/inventory/ItemPicker.vue'
import ItemPicture from '@/components/inventory/ItemPicture.vue'
import ItemTags from '@/components/inventory/ItemTags.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { WHOLE_PARTY } from '@/lib/characters'
import { deriveCombat } from '@/lib/combat'
import { parseApiError } from '@/lib/error'
import { itemClass, lootLook } from '@/lib/items'
import { formatMoney } from '@/lib/money'
import { actionOption, buildPayload, emptyForm, groupErrors, withoutLoot } from '@/lib/quickLog'
import { useGameSessionStore } from '@/stores/gameSession'
import { useInventoryStore } from '@/stores/inventory'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import type { ItemChoice } from '@/types/inventory'
import type { LootItem, SessionEvent } from '@/types/session'

// The loot of this session, and a form to add some. Adding writes a "Looted" line in the log, so
// the table and the log can't disagree: the pencil and the bin here change that line too.
defineProps<{ canWrite: boolean }>()

const store = useGameSessionStore()
const inventory = useInventoryStore()
const toast = useToastStore()
const confirm = useConfirmStore()
onMounted(() => inventory.loadCompendium()) // for the pictures and colours below

const loot = computed(() => store.events.flatMap((e) => (e.details?.loot ?? []).map((item, i) => ({
  key: `${e.id}-${i}`, event: e, index: i, item, picture: lootLook(item, inventory.compendium), by: e.log_characters ?? WHOLE_PARTY,
  verb: actionOption('loot', e.log_action)?.by ?? 'Looted by',
})))) // in the order it was found
const worth = computed(() => loot.value.reduce((sum, { item }) => sum + (item.value_cp ?? 0) * (item.quantity ?? 1), 0))

// by: a character's id, who then has the item; null = the party inventory.
const blank = () => ({ item: null as ItemChoice | null, quantity: '1', amount: null as number | null, magical: false, attunement: false, by: null as number | null })
const form = ref(blank())
const list = ref<HTMLElement | null>(null)
const picker = ref<InstanceType<typeof ItemPicker> | null>(null)
const saving = ref(false)
const error = ref('')

const viewing = ref<{ item: LootItem; owner: string } | null>(null)
const editing = ref<{ event: SessionEvent; index: number } | null>(null)
const goldOpen = ref(false)

const removing = ref(false)
async function remove(event: SessionEvent, index: number, item: LootItem) {
  if (removing.value || !(await confirm.ask({
    title: 'Remove loot', confirmLabel: 'Remove', message: `Remove ${item.name} from the loot? It also leaves the log and the inventory.`,
  }))) return
  removing.value = true
  const rest = withoutLoot(event, index)
  try {
    await (rest ? store.editEvent(event.id, rest) : store.removeEvent(event.id))
    toast.success('Loot removed', item.name)
  } catch (e) {
    toast.apiError(`Could not remove ${item.name}`, e) // e.g. somebody sold or used it already
  } finally {
    removing.value = false
  }
}
const isNew = computed(() => !!form.value.item && !form.value.item.item_id)

async function add() {
  const f = form.value
  if (!f.item) {
    error.value = 'Choose an item, or type a new one.'
    return
  }
  if (saving.value) return
  saving.value = true
  error.value = ''
  const item: ItemChoice = {
    ...f.item, value_cp: f.amount,
    // The compendium already knows this about its own items.
    is_magical: isNew.value ? f.magical || f.attunement : f.item.is_magical, requires_attunement: isNew.value ? f.attunement : f.item.requires_attunement,
  }
  const combat = deriveCombat(store.events)
  try {
    await store.addEvent(buildPayload(
      { ...emptyForm('loot'), character: inventory.characters.find((c) => c.id === f.by)?.name ?? '', items: [{ item, quantity: f.quantity }], to: f.by },
      { combat: combat.active, round: combat.active ? combat.round : null },
    ))
    toast.success('Loot added', item.name)
    picker.value?.clear()
    form.value = { ...blank(), by: f.by } // the next item is usually looted by the same one
    await nextTick()
    list.value?.scrollTo({ top: list.value.scrollHeight }) // it's at the bottom
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(groupErrors(fields))[0] ?? message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="loots flex h-full min-h-0 flex-col gap-3">
    <div class="flex items-center justify-between border-b border-gold pb-3 max-md:flex-wrap max-md:gap-1">
      <h3 class="font-tavern text-2xl font-bold text-crimson">Loots</h3>
      <div class="flex items-center gap-3 max-md:w-full max-md:justify-between">
      <RouterLink :to="{ name: 'inventory', params: { tab: 'ledger' } }" class="text-right text-sm leading-tight max-md:text-left" title="Open the ledger">
        <span class="block text-xs text-almond">Party Gold</span>
        <CoinPurse bare every :coins="store.partyCoins" title="Party Gold" />
      </RouterLink>
      <ArcaneButton
        v-if="canWrite" label="" size="sm" icon="gold-bar" arcane-color="shine" aria-label="Add or subtract party gold" title="Add or subtract gold"
        aria-haspopup="dialog" @click="goldOpen = true"
      />
      </div>
    </div>

    <p v-if="!loot.length" class="flex-1 py-8 text-center text-sm text-almond">No loot yet.</p>
    <ul v-else ref="list" class="min-h-0 flex-1 overflow-y-auto max-lg:max-h-96 max-md:max-h-none">
      <li v-for="l in loot" :key="l.key" class="flex items-center gap-2.5 border-b border-paper-edge/50 py-1.5 pr-1 last:border-0">
        <button
          type="button" class="open" :class="itemClass(l.picture)" :aria-label="`Show ${l.item.name}`" title="Show this item" aria-haspopup="dialog"
          @click="viewing = { item: l.item, owner: l.by }"
        >
          <ItemPicture :item="l.picture" class="size-9" />
          <span class="min-w-0 flex-1 leading-tight">
            <span class="name font-bold wrap-anywhere text-(--rarity-ink)">{{ l.item.name }}</span>
            <span class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-almond">
              {{ l.verb }} {{ l.by }}
              <ItemTags :item="{ is_magical: !!l.item.is_magical, requires_attunement: !!l.item.requires_attunement, tags: [] }" />
            </span>
          </span>
        </button>
        <div class="shrink-0 text-right text-sm leading-tight">
          <span class="font-bold">× {{ l.item.quantity ?? 1 }}</span>
          <span v-if="l.item.value_cp" class="block text-xs text-cedar">{{ formatMoney(l.item.value_cp) }}</span>
        </div>
        <div v-if="canWrite" class="flex shrink-0">
          <button type="button" class="row-button" :aria-label="`Edit ${l.item.name}`" title="Edit" @click="editing = { event: l.event, index: l.index }">
            <FontAwesomeIcon :icon="faPencil" />
          </button>
          <button type="button" class="row-button bin" :aria-label="`Remove ${l.item.name}`" title="Remove" :disabled="removing" @click="remove(l.event, l.index, l.item)">
            <FontAwesomeIcon :icon="faTrash" />
          </button>
        </div>
      </li>
    </ul>
    <p v-if="worth" class="text-right text-xs text-almond">Worth <b class="text-cedar">{{ formatMoney(worth) }}</b> in all</p>

    <form v-if="canWrite" class="flex flex-col gap-2 border-t border-gold pt-3" novalidate @submit.prevent="add">
      <div class="flex items-start gap-2">
        <ItemPicker id="loot-item" ref="picker" v-model="form.item" label="" input-class="tome-input pe-6" class="min-w-0 flex-1" />
        <input id="loot-quantity" v-model="form.quantity" type="number" min="1" aria-label="Quantity" title="Quantity" class="tome-input !w-18" />
      </div>
      <!-- The compendium knows this about its own items; only a new one has to be asked. -->
      <div v-if="isNew" class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <label class="flex items-center gap-1.5"><input v-model="form.magical" type="checkbox" class="accent-gold" /> Magical</label>
        <label class="flex items-center gap-1.5"><input v-model="form.attunement" type="checkbox" class="accent-gold" /> Requires attunement</label>
      </div>
      <div class="flex flex-wrap items-stretch gap-2">
        <select id="loot-by" v-model="form.by" aria-label="Looted by" title="Looted by" class="tome-input min-w-32 !w-auto flex-1">
          <option :value="null">Looted by: Party</option>
          <option v-for="c in inventory.characters" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <MoneyInput id="loot-amount" v-model="form.amount" label="Worth, each" hide-label placeholder="Worth" class="w-40 max-md:w-full" />
        <GlyphButton type="submit" size="sm" icon="gem" class="max-md:min-h-10 max-md:w-full" :label="saving ? 'Adding…' : 'Add'" :disabled="saving" />
      </div>
      <p v-if="error" class="text-sm text-red-700" role="alert">{{ error }}</p>
    </form>

    <LootItemDialog v-if="viewing" :item="viewing.item" :owner="viewing.owner" @close="viewing = null" />
    <EditLootDialog v-if="editing" :event="editing.event" :index="editing.index" @close="editing = null" />
    <QuickGoldDialog v-model:open="goldOpen" />
  </div>
</template>

<style scoped>
.loots { --tome-label: var(--color-maroon); }
.open {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 0.625rem;
  border-radius: 4px;
  text-align: left;
  cursor: pointer;
}
.open:hover .name { text-decoration: underline; text-underline-offset: 2px; }
.open:focus-visible { outline: 2px solid var(--color-gold); }
.row-button {
  border-radius: 4px;
  padding: 0.35rem 0.4rem;
  color: var(--color-almond);
  font-size: 0.85rem;
  cursor: pointer;
}
.row-button:hover { color: var(--color-maroon); }
.row-button.bin { color: var(--color-red); }
.row-button.bin:hover { color: #7a1010; }
.row-button:focus-visible { outline: 2px solid var(--color-gold); }
</style>
