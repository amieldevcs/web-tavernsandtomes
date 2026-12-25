<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import MoneyInput from './MoneyInput.vue'
import { addLedgerEntry, transferMoney } from '@/api/inventory'
import { listSessions } from '@/api/sessions'
import { parseApiError } from '@/lib/error'
import { formatMoney } from '@/lib/money'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import { useToastStore } from '@/stores/toast'
import type { GameSession } from '@/types/session'

// Money in, money out, or from one purse to another.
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
const mode = ref<'gain' | 'spend' | 'transfer'>('spend')
const blank = () => ({
  owner: props.owner ?? null, to: null as number | null, amount: null as number | null, items: '', description: '', session: null as string | null,
})
const form = ref(blank())
const saving = ref(false)
const error = ref('')

const purses = computed(() => [
  { id: null as number | null, name: 'Party gold', money: store.data?.party_money_cp ?? 0 },
  ...store.characters.map((c) => ({ id: c.id as number | null, name: c.name, money: c.money_cp })),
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

async function save() {
  const f = form.value
  if (!f.amount) {
    error.value = 'Enter an amount.'
    return
  }
  if (saving.value) return
  saving.value = true
  error.value = ''
  const id = campaign.current!.campaign_id
  const shared = { description: f.description.trim() || null, session_id: f.session }
  try {
    if (mode.value === 'transfer') await transferMoney(id, { from_character_id: f.owner, to_character_id: f.to, amount_cp: f.amount, ...shared })
    else await addLedgerEntry(id, { character_id: f.owner, amount_cp: mode.value === 'spend' ? -f.amount : f.amount, items: f.items.trim() || null, ...shared })
    toast.success('Written in the ledger', formatMoney(f.amount))
    open.value = false
    emit('changed')
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? message
  } finally {
    saving.value = false
  }
}
const MODES = [['spend', 'Spent'], ['gain', 'Received'], ['transfer', 'Transfer']] as const
</script>

<template>
  <TavernDialog v-model:open="open" title="Gold">
    <form class="grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="save">
      <div class="flex justify-center gap-2 sm:col-span-2" role="group" aria-label="What happened">
        <button v-for="[key, label] in MODES" :key="key" type="button" class="tome-button" :aria-pressed="mode === key" @click="mode = key">{{ label }}</button>
      </div>

      <div>
        <label for="money-owner" class="tome-label">{{ mode === 'transfer' ? 'From' : 'Purse' }}</label>
        <select id="money-owner" v-model="form.owner" class="tome-input">
          <option v-for="p in from" :key="p.id ?? 'party'" :value="p.id">{{ p.name }} ({{ formatMoney(p.money) }})</option>
        </select>
      </div>
      <div v-if="mode === 'transfer'">
        <label for="money-to" class="tome-label">To</label>
        <select id="money-to" v-model="form.to" class="tome-input">
          <option v-for="p in to" :key="p.id ?? 'party'" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <MoneyInput v-model="form.amount" label="Amount" />
      <div v-if="mode !== 'transfer'">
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
