<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import MoneyInput from './MoneyInput.vue'
import { addLedgerEntry, exchangeCoins, transferMoney } from '@/api/inventory'
import { listSessions } from '@/api/sessions'
import { parseApiError } from '@/lib/error'
import { COINS, COIN_KEYS, formatCoins, formatMoney, type Coin } from '@/lib/money'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { GameSession } from '@/types/session'

// Money in, money out, from one purse to another, or other coins at a money changer. That last one
// is the only way to get gold for silver: coins never turn into bigger ones by themselves.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{
  owner?: number | null // the purse it starts with: a character's id, null = the party
  onlyOwner?: boolean // a player: their own purse only
}>()
const emit = defineEmits<{ changed: [] }>()

const store = useInventoryStore()
const campaign = useCampaignStore()
const toast = useToastStore()

const sessions = ref<GameSession[]>([])
const mode = ref<'gain' | 'spend' | 'transfer' | 'exchange'>('spend')
const blank = () => ({
  owner: props.owner ?? null, to: null as number | null, amount: null as number | null, coin: 'gp' as Coin, items: '', description: '', session: null as string | null,
  count: '' as number | '', give: 'sp' as Coin, get: 'gp' as Coin,
})
const form = ref(blank())
const saving = ref(false)
const error = ref('')

const purses = computed(() => [
  { id: null as number | null, name: 'Party gold', coins: store.data?.party_coins ?? {} },
  ...store.characters.map((c) => ({ id: c.id as number | null, name: c.name, coins: c.coins })),
])
const from = computed(() => purses.value.filter((p) => !props.onlyOwner || p.id === props.owner))
const to = computed(() => purses.value.filter((p) => p.id !== form.value.owner))
watch(() => form.value.owner, () => {
  if (form.value.to === form.value.owner) form.value.to = to.value[0]?.id ?? null
})

watch(open, async (isOpen) => {
  if (!isOpen) return
  form.value = blank()
  if (form.value.owner === null) form.value.to = store.characters[0]?.id ?? null
  mode.value = 'spend'
  error.value = ''
  if (!store.data) store.load()
  // Most entries belong to the session that was just played.
  sessions.value = await listSessions(campaign.current!.campaign_id).catch(() => [])
  form.value.session = sessions.value.find((s) => s.status !== 'done')?.session_id ?? null
})

// What the money changer gives back; null = it doesn't come out even.
const received = computed(() => {
  const { count, give, get } = form.value
  const n = Number(count) * COINS[give].copper / COINS[get].copper
  return Number(count) > 0 && Number.isInteger(count) && give !== get && Number.isInteger(n) ? n : null
})

async function save() {
  const f = form.value
  if (mode.value === 'exchange' && received.value === null) {
    error.value = f.give === f.get ? 'Choose two different coins.' : Number(f.count) > 0 && Number.isInteger(f.count)
      ? `One ${f.get} costs ${COINS[f.get].copper / COINS[f.give].copper} ${f.give}, so exchange a multiple of that.` : 'How many coins? Whole ones only.'
    return
  }
  if (mode.value !== 'exchange' && !f.amount) {
    error.value = 'Enter an amount.'
    return
  }
  if (saving.value) return
  saving.value = true
  error.value = ''
  const id = campaign.current!.campaign_id
  const shared = { description: f.description.trim() || null, session_id: f.session }
  try {
    if (mode.value === 'transfer') await transferMoney(id, { from_character_id: f.owner, to_character_id: f.to, amount_cp: f.amount!, coin: f.coin, ...shared })
    else if (mode.value === 'exchange') await exchangeCoins(id, { character_id: f.owner, from: f.give, to: f.get, count: Number(f.count), ...shared })
    else await addLedgerEntry(id, { character_id: f.owner, amount_cp: mode.value === 'spend' ? -f.amount! : f.amount!, coin: f.coin, items: f.items.trim() || null, ...shared })
    toast.success('Written in the ledger', mode.value === 'exchange' ? `${f.count} ${f.give} for ${received.value} ${f.get}` : formatMoney(f.amount!, f.coin))
    open.value = false
    emit('changed')
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? message
  } finally {
    saving.value = false
  }
}
const MODES = [['spend', 'Spent'], ['gain', 'Received'], ['transfer', 'Transfer'], ['exchange', 'Exchange']] as const
</script>

<template>
  <TavernDialog v-model:open="open" title="Gold">
    <form class="grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="save">
      <div class="flex flex-wrap justify-center gap-2 sm:col-span-2" role="group" aria-label="What happened">
        <button v-for="[key, label] in MODES" :key="key" type="button" class="tome-button" :aria-pressed="mode === key" @click="mode = key">{{ label }}</button>
      </div>

      <div>
        <label for="money-owner" class="tome-label">{{ mode === 'transfer' ? 'From' : 'Purse' }}</label>
        <select id="money-owner" v-model="form.owner" class="tome-input">
          <option v-for="p in from" :key="p.id ?? 'party'" :value="p.id">{{ p.name }} ({{ formatCoins(p.coins) }})</option>
        </select>
      </div>
      <div v-if="mode === 'transfer'">
        <label for="money-to" class="tome-label">To</label>
        <select id="money-to" v-model="form.to" class="tome-input">
          <option v-for="p in to" :key="p.id ?? 'party'" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <template v-if="mode === 'exchange'">
        <div>
          <label for="money-count" class="tome-label">Give</label>
          <div class="flex">
            <input id="money-count" v-model="form.count" type="number" min="1" step="1" placeholder="100" class="tome-input min-w-0 rounded-r-none" />
            <select v-model="form.give" aria-label="Give: coin" class="tome-input !w-20 shrink-0 rounded-l-none border-l-0">
              <option v-for="c in COIN_KEYS" :key="c" :value="c" :title="COINS[c].label">{{ c.toUpperCase() }}</option>
            </select>
          </div>
        </div>
        <div>
          <label for="money-get" class="tome-label">Get</label>
          <div class="flex">
            <output for="money-count" class="tome-input min-w-0 rounded-r-none" aria-live="polite">{{ received?.toLocaleString('en-US') ?? '—' }}</output>
            <select id="money-get" v-model="form.get" class="tome-input !w-20 shrink-0 rounded-l-none border-l-0">
              <option v-for="c in COIN_KEYS" :key="c" :value="c" :title="COINS[c].label">{{ c.toUpperCase() }}</option>
            </select>
          </div>
        </div>
      </template>
      <MoneyInput v-else v-model="form.amount" v-model:coin="form.coin" label="Amount" />
      <div v-if="mode === 'gain' || mode === 'spend'">
        <label for="money-items" class="tome-label">Item(s)</label>
        <input id="money-items" v-model="form.items" type="text" maxlength="1000" :placeholder="mode === 'spend' ? 'Rooms at the inn' : 'Quest reward'" class="tome-input" />
      </div>
      <div>
        <label for="money-session" class="tome-label">Session</label>
        <select id="money-session" v-model="form.session" class="tome-input">
          <option :value="null">Outside a session</option>
          <option v-for="s in sessions" :key="s.session_id" :value="s.session_id">#{{ s.session_number }} {{ s.title }}{{ s.status === 'done' ? ' (finished)' : '' }}</option>
        </select>
      </div>
      <div class="sm:col-span-2">
        <label for="money-description" class="tome-label">Description</label>
        <input id="money-description" v-model="form.description" type="text" maxlength="1000" class="tome-input" />
      </div>
      <p v-if="mode === 'exchange'" class="text-xs text-[#cdb994] sm:col-span-2">
        For a visit to a money changer. Coins never turn into bigger ones by themselves; paying does break a bigger coin when it has to.
      </p>
      <p v-if="mode === 'spend' && !onlyOwner" class="text-xs text-[#cdb994] sm:col-span-2">
        This only changes the gold. To put what you bought in the inventory as well, log it as Purchased on the session page.
      </p>

      <p v-if="error" class="tome-error sm:col-span-2" role="alert">{{ error }}</p>
      <div class="flex justify-end sm:col-span-2">
        <ArcaneButton type="submit" size="sm" icon="gold-bar" :label="saving ? 'Saving…' : 'Save'" :disabled="saving" />
      </div>
    </form>
  </TavernDialog>
</template>
