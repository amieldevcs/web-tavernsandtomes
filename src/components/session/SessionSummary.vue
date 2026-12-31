<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import RpgIcon from '@/components/common/RpgIcon.vue'
import { faGem, faPiggyBank, faScroll } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import Panel from '@/components/elements/Panel.vue'
import { formatDate } from '@/lib/format'
import type { GameSession } from '@/types/session'

const props = defineProps<{ session: GameSession }>()

// Placeholder until the AI summary is plugged in. The template reads ai_summary first,
// then the hand-written session_summary, and only then falls back to this.
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.'

const summary = computed(() => props.session.ai_summary || props.session.session_summary || LOREM)
const isPlaceholder = computed(() => !props.session.ai_summary && !props.session.session_summary)

const goldChange = computed(() => props.session.session_gold)
const lootCount = computed(() => (props.session.loot ?? []).reduce((n, i) => n + i.quantity, 0))
</script>

<template>
  <Panel :id="`session-${session.session_number}`">
    <div class="panel-header mb-5 flex flex-1 flex-row items-center gap-4 max-md:mb-3 max-md:flex-wrap max-md:gap-3">
      <div class="session-number flex flex-col items-center gap-2 rounded-lg border border-gold bg-cedar p-3 max-md:gap-1 max-md:p-2">
        <h3 class="m-0 font-playfair text-[16px] max-md:text-[11px] font-bold text-cream uppercase">Session</h3>
        <span class="font-playfair text-[40px] leading-[1] font-bold text-cream max-md:text-[28px]">{{ session.session_number }}</span>
      </div>

      <div class="min-w-0 max-md:flex-1">
        <h2 class="session-title truncate font-title text-[40px] font-bold text-crimson max-md:mb-1 max-md:text-2xl max-md:leading-tight max-md:whitespace-normal max-md:wrap-anywhere">
          {{ session.title || `Session ${session.session_number}` }}
        </h2>
        <!-- in_progress / done. Fixed class strings so Tailwind can see them. -->
        <span
          class="mb-1 inline-block rounded border px-2 py-0.5 text-xs font-bold uppercase"
          :class="session.status === 'done' ? 'border-stone bg-stone/20 text-charcoal' : 'border-gold bg-gold/25 text-cedar'"
        >
          {{ session.status === 'done' ? 'Done' : 'In Progress' }}
        </span>
        <div class="text-sm font-semibold text-charcoal/80">
          <span>{{ formatDate(session.session_date) }}</span>
          <template v-if="session.real_world_location">
            <span class="text-gold"> - </span>
            <span>{{ session.real_world_location }}</span>
          </template>
        </div>
      </div>

      <div class="ms-auto max-md:order-last max-md:w-full">
        <RouterLink
          :to="{ name: 'game-session', params: { id: session.session_id } }"
          class="press flex items-center gap-2 max-md:justify-center rounded border border-gold bg-leather px-4 py-2 font-tavern text-cream hover:bg-cedar focus-visible:outline-2 focus-visible:outline-gold"
        >
          <RpgIcon name="scroll-unfurled" /> Open
        </RouterLink>
      </div>
    </div>

    <div class="session-summary mb-3">
      <b>Session Summary</b>
      <p class="max-md:line-clamp-3 max-md:text-sm" :class="{ 'text-stone italic': isPlaceholder }">{{ summary }}</p>
    </div>

    <div class="session-information flex flex-row flex-wrap gap-2 border-t-1 border-gold pt-5 max-md:gap-1.5 max-md:pt-3">
      <div class="rounded-xl border-2 border-almond bg-timber px-2 py-1 text-[20px] max-md:text-[15px] text-cream" :aria-label="`Party gold: ${session.party_gold} gp`" role="group">
        <FontAwesomeIcon :icon="faPiggyBank" />
        <span class="ms-2 font-tavern">{{ session.party_gold }} gp</span>
        <span v-if="goldChange" class="ms-1 text-sm" :class="goldChange > 0 ? 'text-green' : 'text-orange'">
          ({{ goldChange > 0 ? '+' : '' }}{{ goldChange }})
        </span>
      </div>
      <div class="rounded-xl border-2 border-almond bg-timber px-2 py-1 text-[20px] max-md:text-[15px] text-cream" :aria-label="`Loot items: ${lootCount}`" role="group">
        <FontAwesomeIcon :icon="faGem" />
        <span class="ms-2 font-tavern">{{ lootCount }}</span>
      </div>
      <div class="rounded-xl border-2 border-almond bg-timber px-2 py-1 text-[20px] max-md:text-[15px] text-cream" :aria-label="`Log entries: ${session.events_count ?? 0}`" role="group">
        <FontAwesomeIcon :icon="faScroll" />
        <span class="ms-2 font-tavern">{{ session.events_count ?? 0 }}</span>
      </div>
    </div>
  </Panel>
</template>
