<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDiceD20, faDiceD6 } from '@fortawesome/free-solid-svg-icons'

import Badge from '../common/Badge.vue';
import Avatar from '../common/Avatar.vue';

import { itemClass, lootLook } from '@/lib/items'
import { describeEvent, formatTime, timesText } from '@/lib/sessionLog'
import { badgeColor, eventLook, isCombatEnd, isMiss, isTinted } from '@/lib/quickLog'
import { sortInitiative } from '@/lib/initiative'
import type { SessionEvent } from '@/types/session'
import { useParty } from '@/composables/useParty'
import { useInventoryStore } from '@/stores/inventory'

// One log line: "Character — [Badge] highlight", a detail line, then Notes.
// The same component draws saved lines AND the quick log's "Current Entry" preview,
// so what you see in the preview is exactly what lands in the log.
const props = defineProps<{
    event: SessionEvent
    preview?: boolean // the Current Entry preview: no time, placeholders for empty parts
}>()

const look = computed(() => eventLook(props.event))
const color = computed(() => badgeColor(look.value.color))
const described = computed(() => describeEvent(props.event))
// The compendium knows how rare a logged item is. Loaded once, whoever asks first.
const inventory = useInventoryStore()
onMounted(() => { if (described.value.items.length) inventory.loadCompendium() })
const items = computed(() => described.value.items.map((item) => ({ item, look: itemClass(lootLook(item, inventory.compendium)) })))
const missed = computed(() => isMiss(props.event))

// The logged character's profile picture. Lines store the character by name, so we look the
// name up in the party. "Party", monsters and players without a picture get the default
// avatar, and so does a picture that fails to load.
const { memberFor } = useParty()
const avatarUrl = computed(() => memberFor(props.event.log_characters)?.avatarUrl ?? null)
const avatarBroken = ref(false)
watch(avatarUrl, () => (avatarBroken.value = false))
// Rests and Roll Initiative: a light wash of the badge colour behind the whole entry.
// Done with a CSS variable because Tailwind can't see class names built at runtime.
const tint = computed(() =>
    isTinted(props.event) ? { '--entry-tint': `var(--color-${color.value})` } : undefined,
)

// Dice roll line: 🎲 Perception Roll: 15 (+2 = 17): Passed
const roll = computed(() => described.value.roll)
const rollLabel = computed(() => (roll.value?.purpose ? `${roll.value.purpose} Roll` : 'Roll'))
const rollModifier = computed(() => {
    const r = roll.value
    if (!r || !r.modifier || r.total === null) return ''
    return `(${r.modifier > 0 ? '+' : ''}${r.modifier} = ${r.total})`
})
// Natural 1 = red, natural 20 = shining gold.
const resultClass = computed(() =>
    roll.value?.natural === 20 ? 'nat-20' : roll.value?.natural === 1 ? 'font-bold text-red-600' : 'font-bold',
)
const initiative = computed(() => (props.event.details?.initiative ? sortInitiative(props.event.details.initiative) : []))
</script>
<template>
    <div class="p-2 flex flex-row items-start rounded-md bg-parchment/40" :class="{ 'entry-tinted': tint, 'entry-combat-end': isCombatEnd(event) }" :style="tint">
        <!-- Phones: the time and the buttons go below, so the text has the whole width. -->
        <div class="w-full flex justify-between gap-3 max-md:flex-col max-md:gap-1">
            <div class="flex items-start min-w-0">
                <div class="avatar me-4 max-md:me-2.5 max-md:origin-top-left">
                    <Avatar
                        :src="avatarUrl && !avatarBroken ? avatarUrl : undefined"
                        :alt="event.log_characters ? `${event.log_characters}'s profile picture` : ''"
                        class="object-cover"
                        @error="avatarBroken = true"
                    />
                </div>
                <div class="session-entry max-w-[600px] min-w-0">
                    <div class="session-entry--user mb-2 max-md:mb-1">
                        <span v-if="event.log_characters" class="me-2">{{ event.log_characters }} —</span>
                        <!-- No icon on the badge: the icon sits on the timeline marker instead. -->
                        <Badge :label="look.label" :color="color" :class="{ 'log-badge': !preview }"/>
                        <span v-if="items.length" class="ms-2 font-bold"><template v-for="(row, i) in items" :key="i"><template v-if="i">, </template><span :class="row.look" class="text-(--rarity-ink)">{{ timesText(row.item) }}{{ row.item.name }}</span></template></span>
                        <span v-else-if="described.highlight" class="ms-2 font-medium text-almond">
                            {{ described.highlight }}</span><span v-if="described.suffix" class="text-ink">{{ described.suffix }}</span>
                        <!-- Attack / spell with no damage: it missed. -->
                        <Badge v-if="missed" label="Missed" color="almond" class="ms-2" :class="{ 'log-badge': !preview }"/>
                        <span v-else-if="preview && !roll" class="ms-2 text-stone italic">…</span>
                        <span v-if="event.round" class="ms-2 text-xs text-almond">Round {{ event.round }}</span>
                    </div>

                    <p v-if="roll" class="mb-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink">
                        <FontAwesomeIcon :icon="roll.die && roll.die !== 'd20' ? faDiceD6 : faDiceD20" class="text-almond" :title="roll.die ?? 'd20'" />
                        <span class="sr-only">{{ roll.die ?? 'd20' }}</span>
                        <span>{{ rollLabel }}:</span>
                        <template v-if="roll.result !== null">
                            <span :class="resultClass">{{ roll.result }}</span>
                            <span v-if="rollModifier" class="text-almond">{{ rollModifier }}</span>
                        </template>
                        <template v-if="roll.success !== null">
                            <span v-if="roll.result !== null" class="-ms-1.5">:</span>
                            <span class="font-bold uppercase" :class="roll.success ? 'text-green-700' : 'text-red-700'">
                                {{ roll.success ? 'Passed' : 'Failed' }}
                            </span>
                        </template>
                        <span v-if="roll.natural === 20" class="text-xs font-bold text-dark-gold">NAT 20!</span>
                        <span v-else-if="roll.natural === 1" class="text-xs font-bold text-red-600">NAT 1</span>
                    </p>

                    <p v-if="described.parts.length || described.gold" class="text-sm text-ink mb-1">
                        {{ described.parts.join(' · ') }}<template v-if="described.parts.length && described.gold"> · </template><b v-if="described.gold" :class="described.gold.spent ? 'text-red-700' : 'text-green-700'">{{ described.gold.text }}</b>
                    </p>

                    <ol v-if="initiative.length" class="mb-1 flex flex-wrap gap-1 text-xs">
                        <li v-for="(row, i) in initiative" :key="`${row.name}-${i}`" class="rounded bg-leather px-1.5 py-0.5 text-cream">
                            {{ i + 1 }}. {{ row.name }} ({{ row.total }})
                        </li>
                    </ol>

                    <template v-if="event.note">
                        <p class="font-bold text-sm text-cedar">Notes:</p>
                        <p class="entry text-sm wrap-anywhere">{{ event.note }}</p>
                    </template>
                </div>
            </div>
            <div class="session-logged-time flex shrink-0 flex-col items-end gap-1 max-md:flex-row-reverse max-md:items-center max-md:justify-between">
                <span v-if="!preview" class="text-sm tracking-wider max-md:text-xs">{{ formatTime(event.logged_at) }}</span>
                <!-- Edit / Delete / Move controls from the log list -->
                <slot name="actions" />
            </div>
        </div>
    </div>
</template>
<style>
/* Light tint: ~15% of the entry's colour mixed into parchment, so the text stays easy to
   read, plus a soft border in the same colour. */
.entry-tinted {
    background-color: color-mix(in srgb, var(--entry-tint) 15%, var(--color-parchment));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--entry-tint) 35%, transparent);
}

/* Dark text, like the timeline marker: white can't be read on a light tint over parchment. The
   preview sits on dark leather and keeps it. */
.log-badge { color: var(--color-leather); }

/* The end of a fight: dark red, so all the text on it turns light. */
.entry-combat-end {
    background-color: #5b1a17;
    box-shadow: inset 0 0 0 1px #8c2f28;
    color: var(--color-cream);
}
.entry-combat-end :is(p, span, .log-icon-btn) {
    color: var(--color-cream);
}
.entry-combat-end .log-icon-btn:hover:not(:disabled) {
    color: var(--color-shine);
}

/* A natural 20: gold, glowing, gently pulsing. */
.nat-20 {
    font-weight: 800;
    color: var(--color-dark-gold);
    text-shadow:
        0 0 4px var(--color-yellow),
        0 0 10px var(--color-gold),
        0 0 18px var(--color-shine);
    animation: nat-20-shine 1.4s ease-in-out infinite alternate;
}

@keyframes nat-20-shine {
    from { text-shadow: 0 0 3px var(--color-yellow), 0 0 6px var(--color-gold); }
    to   { text-shadow: 0 0 6px var(--color-yellow), 0 0 14px var(--color-gold), 0 0 24px var(--color-shine); }
}

@media (prefers-reduced-motion: reduce) {
    .nat-20 { animation: none; }
}
</style>
