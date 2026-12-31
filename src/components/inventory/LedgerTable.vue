<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { deleteLedgerEntry, fetchLedger } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { coinList, formatChange, formatCoins, formatMoney } from '@/lib/money'
import { useCampaignStore } from '@/stores/campaign'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import type { LedgerEntry } from '@/types/inventory'

// The global ledger: every change of money, with search and filters.
const props = defineProps<{ canManage: boolean; version: number }>() // version: goes up when money changed elsewhere
const emit = defineEmits<{ changed: [] }>()

const campaign = useCampaignStore()
const toast = useToastStore()
const entries = ref<LedgerEntry[]>([])
const loading = ref(true)
const error = ref('')
let request = 0

async function load() {
  const id = campaign.current?.campaign_id
  if (!id) return
  const current = ++request
  error.value = ''
  try {
    const fresh = await fetchLedger(id)
    if (current === request) entries.value = fresh
  } catch (e) {
    if (current === request) error.value = parseApiError(e).message
  } finally {
    if (current === request) loading.value = false
  }
}
watch(() => [campaign.current?.campaign_id, props.version], load, { immediate: true })

const search = ref('')
const purse = ref<'all' | 'party' | number>('party')
const session = ref<number | 'none' | ''>('')
const type = ref('')
const purses = computed(() => [...new Map(entries.value.filter((e) => e.character_id).map((e) => [e.character_id!, e.character_name!]))])
const sessions = computed(() => [...new Set(entries.value.flatMap((e) => e.session_number ?? []))].sort((a, b) => b - a))

const shown = computed(() => {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean)
  return entries.value.filter((e) => {
    const text = [e.items, e.description, e.character_name ?? 'party', e.created_by].join(' ').toLowerCase()
    return (purse.value === 'all' || (e.character_id ?? 'party') === purse.value)
      && (session.value === '' || (e.session_number ?? 'none') === session.value)
      && (!type.value || e.type === type.value)
      && words.every((w) => text.includes(w))
  })
})
// Between two of our own purses nothing was earned or spent; for one purse it does count.
const sum = (sign: 1 | -1) => shown.value
  .filter((e) => Math.sign(e.amount_cp) === sign && (e.type !== 'transfer' || purse.value !== 'all'))
  .reduce((total, e) => total + e.amount_cp, 0)

const confirm = useConfirmStore()
async function remove(e: LedgerEntry) {
  if (!(await confirm.ask({
    title: 'Take back entry', confirmLabel: 'Take back',
    message: `Take back this entry of ${e.type === 'exchange' ? formatCoins(e.coins) : formatMoney(Math.abs(e.amount_cp))}?${e.type === 'transfer' ? ' Both sides of the transfer are removed.' : ''}`,
  }))) return
  try {
    await deleteLedgerEntry(campaign.current!.campaign_id, e.id)
    toast.success('Entry removed')
    emit('changed')
  } catch (err) {
    toast.apiError('Could not remove the entry', err)
  }
}
const TYPES = { gained: 'Received', spent: 'Spent', sold: 'Sold', transfer: 'Transfer', exchange: 'Exchange' }

// The real coins. Where a bigger one was broken for change ("−1 pp +7 gp" for 3 gp) the amount says
// more, and the coins are in the tooltip.
function amountText(e: LedgerEntry): string {
  const mixed = new Set(coinList(e.coins).map(([, count]) => Math.sign(count))).size === 2
  if (mixed) return e.type === 'exchange' ? formatCoins(e.coins) : formatChange(e.amount_cp)
  return (e.amount_cp > 0 ? '+' : '') + formatCoins(e.coins)
}
</script>

<template>
  <div class="mb-4 grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
    <input v-model="search" type="search" aria-label="Search the ledger" placeholder="Search the ledger…" class="tome-input" />
    <select v-model="purse" aria-label="Purse" class="tome-input">
      <option value="party">Party gold</option><option value="all">Every purse</option>
      <option v-for="[id, name] in purses" :key="id" :value="id">{{ name }}</option>
    </select>
    <select v-model="session" aria-label="Session" class="tome-input">
      <option value="">Every session</option><option v-for="n in sessions" :key="n" :value="n">Session {{ n }}</option><option value="none">Outside a session</option>
    </select>
    <select v-model="type" aria-label="Type" class="tome-input">
      <option value="">Received and spent</option><option v-for="(label, key) in TYPES" :key="key" :value="key">{{ label }}</option>
    </select>
  </div>

  <p v-if="loading" class="py-10 text-center" role="status">Counting the coins…</p>
  <p v-else-if="error" class="tome-error py-10 text-center" role="alert">{{ error }}</p>
  <p v-else-if="!shown.length" class="py-10 text-center text-[#cdb994]">{{ entries.length ? 'Nothing matches these filters.' : 'The ledger is still empty.' }}</p>
  <div v-else class="relative overflow-x-auto rounded border border-gold/60">
    <table class="ledger w-full text-left text-sm xl:min-w-[46rem]">
      <thead class="bg-leather font-tavern text-base text-shine">
        <tr>
          <th class="p-2.5">Session</th><th class="p-2.5">Type</th><th class="p-2.5">Item(s)</th><th class="p-2.5">Description</th>
          <th class="p-2.5">Purse</th><th class="p-2.5 text-right">Amount</th><th v-if="canManage" class="p-2.5"><span class="sr-only">Remove</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in shown" :key="e.id" class="border-t border-almond/50 align-top odd:bg-white/3">
          <td class="p-2.5" data-cell="session">{{ e.session_number ? `#${e.session_number}` : '—' }}</td>
          <td class="p-2.5" data-cell="type">{{ TYPES[e.type] }}</td>
          <td class="p-2.5 wrap-anywhere" :data-cell="e.items ? 'items' : 'none'">{{ e.items ?? '—' }}</td>
          <td class="p-2.5 wrap-anywhere" :data-cell="e.description ? 'description' : 'none'">{{ e.description ?? '—' }}</td>
          <td class="p-2.5" data-cell="purse">{{ e.character_name ?? 'Party' }}</td>
          <td class="p-2.5 text-right font-bold whitespace-nowrap" data-cell="amount" :class="e.amount_cp < 0 ? 'text-[#ff9d92]' : e.amount_cp > 0 ? 'text-[#8fe3a4]' : ''" :title="formatCoins(e.coins)">{{ amountText(e) }}</td>
          <td v-if="canManage" class="p-2.5 text-right" data-cell="remove">
            <span v-if="e.from_log" class="text-xs text-[#a8977b]" title="Change or delete its line on the session page">From the log</span>
            <button v-else type="button" class="text-xs text-[#ffb3aa] underline" @click="remove(e)">Remove</button>
          </td>
        </tr>
      </tbody>
      <tfoot class="border-t border-gold bg-leather/60 font-bold">
        <tr>
          <td colspan="5" class="p-2.5">Received {{ formatMoney(sum(1)) }}, spent {{ formatMoney(-sum(-1)) }}</td>
          <td class="p-2.5 text-right whitespace-nowrap">{{ formatChange(sum(1) + sum(-1)) }}</td><td v-if="canManage"></td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<style scoped>
/* Tablets: less space between the seven columns, so they all fit. */
@media (max-width: 1023.98px) {
  .ledger :is(th, td) { padding: 0.5rem 0.35rem; }
}
/* Phones: seven columns don't fit, so every entry is a small block instead of a row:
   what and how much on top, then the items and the description, then where it belongs. */
@media (max-width: 743.98px) {
  .ledger, .ledger tbody { display: block; }
  .ledger thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .ledger tbody tr { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 0.15rem 0.6rem; padding: 0.6rem 0.7rem; }
  .ledger tbody td { padding: 0; }
  .ledger [data-cell='type'] { grid-area: 1 / 1 / auto / 3; font-family: var(--font-tavern); font-size: 1rem; color: var(--color-shine); }
  .ledger [data-cell='amount'] { grid-area: 1 / 3; }
  .ledger [data-cell='items'] { grid-area: 2 / 1 / auto / -1; font-weight: 600; }
  .ledger [data-cell='description'] { grid-area: 3 / 1 / auto / -1; color: #cdb994; }
  .ledger [data-cell='none'] { display: none; }
  .ledger [data-cell='session'] { grid-area: 4 / 1; font-size: 0.75rem; color: #a8977b; }
  .ledger [data-cell='purse'] { grid-area: 4 / 2; font-size: 0.75rem; color: #a8977b; }
  .ledger [data-cell='remove'] { grid-area: 4 / 3; }
  .ledger tfoot { display: block; }
  .ledger tfoot tr { display: flex; justify-content: space-between; }
}
</style>
