<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import inventoryImage from '@/assets/icons/armor-gold.png'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import RpgIcon from '@/components/common/RpgIcon.vue'
import Panel from '@/components/elements/Panel.vue'
import PanelTitle from '@/components/elements/PanelTitle.vue'
import AddItemDialog from '@/components/inventory/AddItemDialog.vue'
import CharacterGear from '@/components/inventory/CharacterGear.vue'
import { faPiggyBank } from '@fortawesome/free-solid-svg-icons'
import CoinPurse from '@/components/inventory/CoinPurse.vue'
import ItemFilterBar from '@/components/inventory/ItemFilterBar.vue'
import ItemInfoDialog from '@/components/inventory/ItemInfoDialog.vue'
import ItemPanel from '@/components/inventory/ItemPanel.vue'
import ItemRow from '@/components/inventory/ItemRow.vue'
import LedgerTable from '@/components/inventory/LedgerTable.vue'
import MoneyDialog from '@/components/inventory/MoneyDialog.vue'
import ListWithCard from '@/components/tome/ListWithCard.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import { useItemRemoval } from '@/composables/useItemRemoval'
import { useSessionAccess } from '@/composables/useSessionAccess'
import { emptyFilters, filterItems, groupItems, totalQuantity } from '@/lib/items'
import { formatMoney } from '@/lib/money'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import type { PanelTitleSettings } from '@/types/panelTitle'

// Inventory: what the party owns (the masterlist), what each character has, and the ledger.
withDefaults(defineProps<{ tab?: 'party' | 'characters' | 'ledger' }>(), { tab: 'party' })

const store = useInventoryStore()
const campaign = useCampaignStore()
const auth = useAuthStore()
const isPhone = useIsPhone()
const { canWrite: canManage, canAddItems, canEditLedger } = useSessionAccess()
const remove = useItemRemoval(changed)

const TABS = [
  { key: 'party', label: 'Party Inventory', icon: 'double-team' },
  { key: 'characters', label: 'Characters', icon: 'knight-helmet' },
  { key: 'ledger', label: 'Ledger', icon: 'scroll-unfurled' },
] as const

const filters = ref(emptyFilters())
const selectedId = ref<number | null>(null)
const characterId = ref<number | null>(null)
const adding = ref(false)
const homebrew = ref(false)
const money = ref(false)
const ledgerVersion = ref(0)

watch(() => campaign.current?.campaign_id, () => {
  filters.value = emptyFilters()
  selectedId.value = characterId.value = null
  store.load()
  campaign.loadMembers()
}, { immediate: true })

const shown = computed(() => filterItems(store.items, filters.value))
// By kind, unless a kind or an order was chosen: "rarest first" is about everything together.
const groups = computed(() => (filters.value.group === 'all' && filters.value.sort === 'name' ? groupItems(shown.value) : [{ label: '', items: shown.value }]))
const filtered = computed(() => JSON.stringify(filters.value) !== JSON.stringify(emptyFilters()))
const tags = computed(() => [...new Set(store.items.flatMap((i) => i.tags))].sort())
const worth = computed(() => shown.value.reduce((sum, i) => sum + (i.own_value_cp ?? 0) * i.quantity, 0))
const selected = computed(() => store.items.find((i) => i.id === selectedId.value) ?? null)
const nameOf = (id: number | null) => store.characters.find((c) => c.id === id)?.name

const character = computed(() =>
  store.characters.find((c) => c.id === characterId.value)
  ?? store.characters.find((c) => c.user_id === auth.user?.id)
  ?? store.characters[0] ?? null)
// The full picture is only in the members list.
const artOf = (id: number) => campaign.members.find((m) => m.character?.id === id)?.character?.character_image_url ?? null
const isMine = (id: number | null) => id !== null && id === campaign.current?.my_character_id

function changed() {
  store.load()
  ledgerVersion.value++
}

// The gold stays in view, so the card of a selected item stops below it (see ListWithCard).
const purse = ref<HTMLElement | null>(null)
const { height: purseHeight } = useElementSize(purse, undefined, { box: 'border-box' })
const cardTop = computed(() => `calc(6.25rem + ${Math.round(purseHeight.value)}px)`)

const settings = computed<PanelTitleSettings>(() => ({
  description: 'Everything the party owns, who carries it, and where the gold went.',
  buttons: [
    { label: 'Add Item', variant: 'arcane', icon: 'health-increase', intent: 'success', onClick: () => (adding.value = true), roles: ['admin', 'story_writer'] },
    { label: 'Homebrew Item', variant: 'arcane', icon: 'forging', tone: 'purple', onClick: () => (homebrew.value = true), roles: ['admin', 'story_writer'] },
  ],
}))
</script>

<template>
  <!-- Phones: the tabs come first, above the title. -->
  <div class="flex flex-col">
    <PanelTitle title="Inventory" :sub-title="campaign.current?.campaign_name ?? 'No campaign'" :img-src="inventoryImage" :settings="settings" class="mb-4" />
    <nav v-if="campaign.hasCampaign" aria-label="Inventory sections" class="mb-4 flex flex-wrap gap-2 max-md:order-first max-md:mb-3 max-md:grid max-md:grid-cols-3 max-md:gap-1.5">
      <GlyphButton
        v-for="t in TABS" :key="t.key" :to="{ name: 'inventory', params: { tab: t.key === 'party' ? '' : t.key } }" :label="t.label" :icon="isPhone ? undefined : t.icon" size="sm"
        class="tab" :active="tab === t.key" :aria-current="tab === t.key ? 'page' : undefined"
      />
    </nav>
  </div>

  <Panel v-if="!campaign.hasCampaign" class="text-center">
    <p class="py-8">Items belong to a campaign. <RouterLink :to="{ name: 'campaign-new' }" class="font-bold underline">Start one first.</RouterLink></p>
  </Panel>
  <template v-else>
    <div v-if="store.data" ref="purse" class="party-gold mb-4">
      <CoinPurse :coins="store.data.party_coins" title="Party Gold">
        <ArcaneButton v-if="canEditLedger" size="sm" phone-icon label="Spend, receive or transfer" :icon="faPiggyBank" iconType="fontawesome" @click="money = true" />
      </CoinPurse>
    </div>

    <div v-if="!store.data" class="tome text-center">
      <p v-if="store.error" class="tome-error py-10" role="alert">{{ store.error }} <button type="button" class="underline" @click="store.load()">Try again</button></p>
      <p v-else class="py-10 font-tavern text-lg" role="status">Opening the chests…</p>
    </div>

    <!-- Party: the masterlist -->
    <ListWithCard v-else-if="tab === 'party'" label="Items" title="Item" :selected="!!selected" hint="Choose an item to read about it." :style="{ '--card-top': cardTop }" @close="selectedId = null">
      <ItemFilterBar v-model="filters" :characters="store.characters" :tags="tags" />

      <p class="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#cdb994]" role="status">
        <span>{{ totalQuantity(shown) }} items in {{ shown.length }} stacks<template v-if="worth">, loot worth {{ formatMoney(worth) }}</template></span>
        <button v-if="filtered" type="button" class="underline" @click="filters = emptyFilters()">Clear filters</button>
      </p>

      <template v-for="g in groups" :key="g.label">
        <h3 v-if="g.label" class="tome-heading">{{ g.label }} <small>{{ g.items.length }}</small></h3>
        <div class="grid grid-cols-[minmax(0,1fr)] gap-1.5">
          <ItemRow
            v-for="i in g.items" :key="i.id" :item="i" :owner="nameOf(i.character_id)" :selected="i.id === selectedId" :removable="canManage"
            @open="selectedId = i.id === selectedId ? null : i.id" @remove="remove(i)"
          />
        </div>
      </template>
      <p v-if="!shown.length" class="py-10 text-center text-[#cdb994]">{{ filtered ? 'Nothing matches these filters.' : 'Nobody owns anything yet.' }}</p>

      <template #card>
        <ItemPanel v-if="selected" :item="selected" :owner="nameOf(selected.character_id) ?? 'Party inventory'" :can-wear="canManage || isMine(selected.character_id)" :can-manage="canManage" @changed="changed" />
      </template>
    </ListWithCard>

    <!-- Characters: what each of them wears and carries -->
    <template v-else-if="tab === 'characters'">
      <Panel v-if="!character" class="text-center"><p class="py-8">Nobody in this party has a character yet.</p></Panel>
      <template v-else>
        <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Character">
          <button v-for="c in store.characters" :key="c.id" type="button" class="tome-button" :aria-pressed="c.id === character.id" @click="characterId = c.id">
            <img v-if="c.picture_url" :src="c.picture_url" alt="" class="size-6 rounded-full object-cover" /><RpgIcon v-else name="helmet" /> {{ c.name }}
          </button>
        </div>
        <Panel>
          <div class="grid gap-6">
            <CharacterGear
              :key="character.id" :character="{ id: character.id, name: character.name, coins: character.coins, image: artOf(character.id) }"
              :items="store.items.filter((i) => i.character_id === character!.id)" :limits="store.data.limits" :is-mine="isMine(character.id)" @changed="changed"
            />
          </div>
        </Panel>
      </template>
    </template>

    <section v-else class="tome" aria-label="Ledger"><LedgerTable :can-manage="canEditLedger" :version="ledgerVersion" @changed="changed" /></section>

    <template v-if="canAddItems">
      <AddItemDialog v-model:open="adding" :owner="tab === 'characters' ? character?.id : null" @added="changed" />
      <ItemInfoDialog v-model:open="homebrew" :item-id="null" @saved="changed" />
    </template>
    <MoneyDialog v-if="canEditLedger" v-model:open="money" @changed="changed" />
  </template>
</template>

<style scoped>
/* Below the header (which has z-index 20) while the items scroll by. Not on phones: there the
   header takes two rows. */
@media (min-width: 46.5rem) {
  .party-gold { position: sticky; top: 5.5rem; z-index: 10; border-radius: 6px; box-shadow: 0 8px 18px #0009; }
}
/* Three equal tabs across the screen, only their titles. */
@media (max-width: 743.98px) {
  .tab.glyph-button.is-sm { min-height: 40px; padding-inline: 4px; }
}
</style>
