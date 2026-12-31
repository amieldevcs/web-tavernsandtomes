<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faDiceD20, faDiceD6, faFeatherPointed, faSkull, faUsers, faXmark } from '@fortawesome/free-solid-svg-icons'

import Badge from '../common/Badge.vue';
import Avatar from '../common/Avatar.vue';
import MoneyChange from '../common/MoneyChange.vue';

import { itemClass, lootLook } from '@/lib/items'
import { NARRATOR, WHOLE_PARTY } from '@/lib/characters'
import { describeEvent, describeGroup, formatTime, timesText } from '@/lib/sessionLog'
import { badgeColor, eventLook, isCombatEnd, isMiss, isTinted } from '@/lib/quickLog'
import { sortInitiative } from '@/lib/initiative'
import type { SessionEvent } from '@/types/session'
import { useParty } from '@/composables/useParty'
import { useGameSessionStore } from '@/stores/gameSession'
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
// Story notes from before there was a narrator have no name.
const who = computed(() => props.event.log_characters ?? (props.event.log_action === 'story' ? NARRATOR : null))
const session = useGameSessionStore()
const groupIcon = computed(() => {
    if (!who.value) return props.event.log_type === 'combat' ? look.value.icon : null // a new round is nobody's
    if (session.enemyNames.has(who.value)) return faSkull
    return { [NARRATOR]: faFeatherPointed, [WHOLE_PARTY]: faUsers }[who.value]
})
const avatarUrl = computed(() => memberFor(props.event.log_characters)?.avatarUrl ?? null)
const avatarBroken = ref(false)
watch(avatarUrl, () => (avatarBroken.value = false))
// Rests and Roll Initiative: a light wash of the badge colour behind the whole entry.
// Done with a CSS variable because Tailwind can't see class names built at runtime.
const tint = computed(() =>
    isTinted(props.event) ? { '--entry-tint': `var(--color-${color.value})` } : undefined,
)

// Dice roll line: 🎲 Perception Roll: 15 [+2 = 17] vs DC 15 ✓
const roll = computed(() => described.value.roll)
const isAttack = computed(() => props.event.log_action === 'attack' || props.event.log_action === 'cast_spell')
const rollLabel = computed(() => (roll.value?.purpose ? `${roll.value.purpose} Roll` : isAttack.value ? 'To hit' : 'Roll'))
const group = computed(() => describeGroup(props.event))
const rollModifier = computed(() => {
    const r = roll.value
    if (!r || r.result === null || !r.modifier || r.total === null) return ''
    return `[${r.modifier > 0 ? '+' : ''}${r.modifier} = ${r.total}]`
})
// Natural 1 = red, natural 20 = shining gold.
const resultClass = computed(() =>
    roll.value?.natural === 20 ? 'nat-20' : roll.value?.natural === 1 ? 'font-bold text-red-600' : 'font-bold',
)
const initiative = computed(() => (props.event.details?.initiative ? sortInitiative(props.event.details.initiative) : []))
</script>
<template>
    <div class="p-2 flex flex-row items-start rounded-md" :class="{ 'bg-parchment/40': !preview, 'bg-parchment/90': preview, 'entry-tinted': tint, 'entry-combat-end': isCombatEnd(event) }" :style="tint">
        <!-- Phones: the time and the buttons go below, so the text has the whole width. -->
        <div class="w-full flex justify-between gap-3 max-md:flex-col max-md:gap-1">
            <div class="flex items-start min-w-0">
                <div class="avatar me-4 shrink-0 max-md:me-2.5 max-md:origin-top-left">
                    <span v-if="groupIcon" class="grid size-10 place-items-center rounded-full border border-[#ab7845] bg-[radial-gradient(circle_at_30%_20%,#805235,#352119)] text-[#ffe0ab]" aria-hidden="true">
                        <FontAwesomeIcon :icon="groupIcon" />
                    </span>
                    <Avatar
                        v-else
                        :src="avatarUrl && !avatarBroken ? avatarUrl : undefined"
                        :alt="event.log_characters ? `${event.log_characters}'s profile picture` : ''"
                        class="object-cover"
                        @error="avatarBroken = true"
                    />
                </div>
                <div class="session-entry max-w-[600px] min-w-0">
                    <div class="session-entry--user mb-2 max-md:mb-1">
                        <span v-if="who" class="me-2">{{ who }} —</span>
                        <!-- No icon on the badge: the icon sits on the timeline marker instead. -->
                        <Badge :label="look.label" :color="color" class="log-badge"/>
                        <span v-if="items.length" class="ms-2 font-bold"><template v-for="(row, i) in items" :key="i"><template v-if="i">, </template><span :class="row.look" class="text-(--rarity-ink)">{{ timesText(row.item) }}{{ row.item.name }}</span></template></span>
                        <span v-else-if="described.highlight" class="ms-2 font-medium text-almond">
                            {{ described.highlight }}</span><span v-if="described.suffix" class="text-ink">{{ described.suffix }}</span>
                        <Badge v-if="event.details?.critical" label="Critical!" color="gold" class="log-badge ms-2"/>
                        <Badge v-if="missed" label="Missed" color="almond" class="log-badge ms-2"/>
                        <span v-else-if="preview && !roll && !group && !items.length && !described.highlight && !described.gold" class="ms-2 text-stone italic">…</span>
                        <span v-if="event.round" class="ms-2 text-xs text-almond">Round {{ event.round }}</span>
                    </div>

                    <p v-if="roll" class="mb-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink">
                        <FontAwesomeIcon :icon="roll.die && roll.die !== 'd20' ? faDiceD6 : faDiceD20" class="text-almond" />
                        <span class="sr-only">{{ roll.die ?? 'd20' }}</span>
                        <span>{{ rollLabel }}:</span>
                        <template v-if="roll.result !== null">
                            <span :class="resultClass">{{ roll.result }}</span>
                            <span v-if="rollModifier" class="text-almond">{{ rollModifier }}</span>
                        </template>
                        <!-- Only the total was called out: nobody knows the die. -->
                        <span v-else-if="roll.total !== null" class="font-bold">{{ roll.total }}</span>
                        <span v-if="roll.dc !== null" class="text-almond">vs DC {{ roll.dc }}</span>
                        <template v-if="roll.success !== null">
                            <FontAwesomeIcon :icon="roll.success ? faCheck : faXmark" :class="roll.success ? 'text-green-700' : 'text-red-700'" />
                            <span class="sr-only">{{ roll.success ? (isAttack ? 'Hit' : 'Passed') : (isAttack ? 'Missed' : 'Failed') }}</span>
                        </template>
                        <span v-if="roll.natural === 20" class="text-xs font-bold text-dark-gold">NAT 20!</span>
                        <span v-else-if="roll.natural === 1" class="text-xs font-bold text-red-600">NAT 1</span>
                    </p>

                    <div v-if="group" class="mb-1 text-sm text-ink">
                        <p>
                            <b>{{ group.purpose || '…' }}</b><span v-if="group.dc != null" class="text-almond"> vs DC {{ group.dc }}</span><template v-if="group.known">: {{ group.passed }} of {{ group.count }} passed</template>
                            <template v-if="group.together !== null"> · <b :class="group.together ? 'text-green-700' : 'text-red-700'">the group {{ group.together ? 'succeeds' : 'fails' }}</b></template>
                        </p>
                        <!-- Four in a row; two on a phone, so the names stay readable. -->
                        <ul class="my-1 grid grid-cols-4 gap-1 text-xs max-md:grid-cols-2">
                            <li v-for="r in group.rows" :key="r.name" class="flex items-center gap-1 rounded bg-leather px-1.5 py-0.5 text-cream">
                                {{ r.name }} <b v-if="r.total !== null">{{ r.total }}</b>
                                <template v-if="r.success !== null">
                                    <FontAwesomeIcon :icon="r.success ? faCheck : faXmark" :class="r.success ? 'text-[#8fdc8a]' : 'text-[#ff9d92]'" /><span class="sr-only">{{ r.success ? 'passed' : 'failed' }}</span>
                                </template>
                            </li>
                        </ul>
                        <p v-if="group.on_success"><FontAwesomeIcon :icon="faCheck" class="text-green-700" /><span class="sr-only">Who passes:</span> {{ group.on_success }}</p>
                        <p v-if="group.on_fail"><FontAwesomeIcon :icon="faXmark" class="text-red-700" /><span class="sr-only">Who fails:</span> {{ group.on_fail }}</p>
                    </div>

                    <p v-if="described.parts.length || described.gold" class="text-sm text-ink mb-1">
                        {{ described.parts.join(' · ') }}<template v-if="described.parts.length && described.gold"> · </template><template v-if="described.gold"><MoneyChange :copper="described.gold.copper" :coin="described.gold.coin" /><template v-if="described.gold.owner"> ({{ described.gold.owner }})</template></template>
                    </p>

                    <ol v-if="initiative.length" class="mb-1 grid grid-cols-4 gap-1 text-xs max-md:grid-cols-2">
                        <li v-for="(row, i) in initiative" :key="`${row.name}-${i}`" class="rounded bg-leather px-1.5 py-0.5 text-cream">
                            {{ i + 1 }}. {{ row.name }} [{{ row.total }}]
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

/* Dark text, like the timeline marker: white can't be read on a light tint over parchment. */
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
