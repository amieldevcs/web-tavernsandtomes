<script setup lang="ts">
import { computed } from 'vue'

import Badge from '../common/Badge.vue';
import Avatar from '../common/Avatar.vue';

import { describeEvent, formatTime } from '@/lib/sessionLog'
import { eventLook } from '@/lib/quickLog'
import { sortInitiative } from '@/lib/initiative'
import type { SessionEvent } from '@/types/session'

// One log line: "Character — [Badge] highlight", a detail line, then Notes.
// The same component draws saved lines AND the quick log's "Current Entry" preview,
// so what you see in the preview is exactly what lands in the log.
const props = defineProps<{
    event: SessionEvent
    preview?: boolean // the Current Entry preview: no time, placeholders for empty parts
}>()

const look = computed(() => eventLook(props.event))
// Pearl is a glow colour for the dark toolbar; on parchment a badge needs something darker.
const badgeColor = computed(() => (look.value.color === 'pearl' ? 'almond' : look.value.color))
const described = computed(() => describeEvent(props.event))
const initiative = computed(() => (props.event.details?.initiative ? sortInitiative(props.event.details.initiative) : []))
</script>
<template>
    <div class="p-2 flex flex-row items-start rounded-md bg-parchment/40">
        <div class="w-full flex justify-between gap-3">
            <div class="flex items-start min-w-0">
                <div class="avatar me-4">
                    <Avatar />
                </div>
                <div class="session-entry max-w-[600px] min-w-0">
                    <div class="session-entry--user mb-2">
                        <span v-if="event.log_characters" class="me-2">{{ event.log_characters }} —</span>
                        <Badge :label="look.label" :color="badgeColor" :icon="look.icon" iconType="fontawesome"/>
                        <span v-if="described.highlight" class="ms-2 item-looted font-medium rarity-uncommon text-almond">
                            {{ described.highlight }}
                        </span>
                        <span v-else-if="preview" class="ms-2 text-stone italic">…</span>
                        <span v-if="event.round" class="ms-2 text-xs text-almond">Round {{ event.round }}</span>
                    </div>

                    <p v-if="described.parts.length" class="text-sm text-ink mb-1">{{ described.parts.join(' · ') }}</p>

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
            <div class="session-logged-time flex shrink-0 flex-col items-end gap-1">
                <span v-if="!preview" class="text-sm tracking-wider">{{ formatTime(event.logged_at) }}</span>
                <!-- Edit / Delete / Move controls from the log list -->
                <slot name="actions" />
            </div>
        </div>
    </div>
</template>
<style>
</style>
