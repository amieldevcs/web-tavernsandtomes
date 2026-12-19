<script setup lang="ts">
// Party gold + aggregated loot of a session. Read-only: loot and gold are ADDED through the
// quick-log panel (a "loot" or "purchased" line), so the totals always come from the log.
defineProps<{
  partyGold: number
  goldBefore: number // carried in from earlier sessions
  loot: { name: string; quantity: number }[]
}>()
</script>

<template>
  <div>
    <h3 class="font-tavern text-xl font-bold text-crimson">Loot</h3>

    <div class="mb-3 w-full border-b-1 border-gold pb-3">
      <div class="flex justify-between">
        <span class="text-sm font-medium text-crimson">Party Gold:</span>
        <span class="text-sm font-bold text-gold">{{ partyGold }} gp</span>
      </div>
      <div class="flex justify-between text-xs text-almond">
        <span>Carried in</span><span>{{ goldBefore }} gp</span>
      </div>
    </div>

    <p v-if="loot.length === 0" class="text-sm text-stone">No loot yet.</p>
    <ul v-else class="loot-ledger flex max-h-[15rem] flex-col gap-1 overflow-y-auto bg-parchment/80 p-1">
      <li v-for="item in loot" :key="item.name" class="flex justify-between text-sm">
        <span class="font-bold">{{ item.name }}</span>
        <span>× {{ item.quantity }}</span>
      </li>
    </ul>
  </div>
</template>
