<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import MoneyInput from '@/components/inventory/MoneyInput.vue'
import { deriveCombat } from '@/lib/combat'
import { parseApiError } from '@/lib/error'
import { faPiggyBank } from '@fortawesome/free-solid-svg-icons'
import { formatChange, formatCoins, formatMoney, type Coin } from '@/lib/money'
import { goldPayload } from '@/lib/quickLog'
import { useGameSessionStore } from '@/stores/gameSession'
import { useToastStore } from '@/stores/toast'

// 100 adds to the party gold, -100 takes from it. Writes a log line, so it's in the ledger too
// and can be edited or deleted there.
const open = defineModel<boolean>('open', { required: true })

const store = useGameSessionStore()
const toast = useToastStore()

const amount = ref<number | null>(null)
const coin = ref<Coin>('gp')
const note = ref('')
const saving = ref(false)
const error = ref('')
watch(open, () => {
  amount.value = null
  coin.value = 'gp'
  note.value = ''
  error.value = ''
})

const now = computed(() => Math.round(store.partyGold * 100))

async function save() {
  if (!amount.value) {
    error.value = 'Enter an amount, like 100 or -100.'
    return
  }
  if (saving.value) return
  saving.value = true
  error.value = ''
  const combat = deriveCombat(store.events)
  try {
    const change = amount.value
    await store.addEvent(goldPayload(change, note.value, { combat: combat.active, round: combat.active ? combat.round : null }, coin.value))
    toast.success('Party gold changed', formatChange(change, coin.value))
    open.value = false
  } catch (e) {
    const { message, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <TavernDialog v-model:open="open" title="Party gold" size="sm">
    <form class="grid gap-4" novalidate @submit.prevent="save">
      <div>
        <MoneyInput id="quick-gold" v-model="amount" v-model:coin="coin" signed label="Amount" placeholder="100 or -100" />
        <p class="mt-1 text-xs text-[#cdb994]" aria-live="polite">
          The party has {{ formatCoins(store.partyCoins) }}, worth {{ formatMoney(now) }}<template v-if="amount"> → <b :class="now + amount < 0 ? 'text-[#ff9d92]' : 'text-shine'">{{ formatMoney(now + amount) }}</b></template>
        </p>
      </div>
      <div>
        <label for="quick-gold-note" class="tome-label">What for (optional)</label>
        <input id="quick-gold-note" v-model="note" type="text" maxlength="1000" placeholder="Rooms at the inn" class="tome-input" />
      </div>
      <p v-if="error" class="tome-error" role="alert">{{ error }}</p>
      <div class="flex justify-end">
        <ArcaneButton
          type="submit" size="sm" :icon="faPiggyBank" iconType="fontawesome" :arcane-color="(amount ?? 0) < 0 ? 'red' : 'shine'" :disabled="saving"
          :loading="saving" :label="saving ? 'Saving…' : (amount ?? 0) < 0 ? 'Subtract' : 'Add'"
        />
      </div>
    </form>
  </TavernDialog>
</template>
