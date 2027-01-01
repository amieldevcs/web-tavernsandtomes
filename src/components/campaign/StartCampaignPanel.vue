<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import Panel from '@/components/elements/Panel.vue'
import Separator from '@/components/elements/Separator.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import { startCampaign } from '@/api/campaign'
import { parseApiError } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import type { Campaign } from '@/types/campaign'
import IconSwords from '~icons/material-symbols/Swords'
import { useToastStore } from '@/stores/toast'

const props = defineProps<{ campaign: Campaign }>()
// The parent decides what to refresh after a start; we only announce what happened.
const emit = defineEmits<{ (e: 'started'): void; (e: 'close'): void }>()

// The party comes from the campaign store (cached, shared with the Party panel).
const store = useCampaignStore()
onMounted(() => store.loadMembers())

const confirmed = ref(false)
const dungeonMasterId = ref<number | ''>('')
// User ids, as many as you like. Starts with whoever already has the role, because starting
// saves this list as it is.
const storyWriterIds = ref<number[]>([])
watch(() => store.members, (members) => {
    storyWriterIds.value = members.filter((m) => m.is_story_writer).map((m) => m.id)
}, { immediate: true })
const submitting = ref(false)
const errorMessage = ref('')

const canStart = computed(() => confirmed.value && dungeonMasterId.value !== '' && !submitting.value)

const toast = useToastStore()

async function start() {
    if (!canStart.value || dungeonMasterId.value === '') return

    submitting.value = true
    errorMessage.value = ''

    try {
        await startCampaign(props.campaign.campaign_id, {
            assigned_dungeon_master: dungeonMasterId.value,
            story_writers: storyWriterIds.value,
        })
        toast.success('The adventure begins!', 'Session 1 has been created.')
        emit('started')
    } catch (e) {
        // Show the API's own message when there is one
        errorMessage.value = parseApiError(e).message
        toast.error('Could not start the campaign', errorMessage.value)
    } finally {
        submitting.value = false
    }
}
</script>

<template>
<Panel>
    <div class="flex items-start justify-between gap-3">
        <h3 class="font-tavern text-xl font-bold text-almond">Start the Campaign</h3>
        <button type="button" class="text-xl text-stone hover:text-red" aria-label="Close" @click="emit('close')">×</button>
    </div>
    <Separator />

    <p class="mt-3 mb-4 text-sm text-ink">
        Choose who will be the Dungeon Master and who writes the story. Starting creates Session 1 and locks the campaign's
        details. You can still invite players afterwards.
    </p>

    <p v-if="store.loadingMembers" class="text-sm text-stone">Loading the party…</p>
    <p v-else-if="store.membersError" class="text-sm text-red">
        Could not load the party.
        <button type="button" class="underline" @click="store.loadMembers(true)">Try again</button>
    </p>

    <template v-else>
        <label for="dungeon_master" class="block font-tavern font-bold text-stone text-sm mb-1">Dungeon Master</label>
        <select
            id="dungeon_master"
            v-model="dungeonMasterId"
            class="block py-2.5 px-0 w-full mb-4 bg-transparent border-0 border-b-2 border-stone focus:outline-none focus:ring-0 focus:border-gold"
        >
            <option value="" disabled>Pick a party member…</option>
            <option v-for="m in store.members" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>

        <fieldset class="mb-5">
            <legend class="mb-1 font-tavern text-sm font-bold text-stone">Story Writers (optional)</legend>
            <p class="mb-2 text-xs text-stone">
                They write, finish and delete sessions, and manage the inventory, the party's money and the guild.
                Campaign admins can already do all of this.
            </p>
            <div class="grid grid-cols-2 gap-2 md:grid-cols-3">
                <label v-for="m in store.members" :key="m.id" class="relative cursor-pointer">
                    <input v-model="storyWriterIds" type="checkbox" :value="m.id" class="peer sr-only" />
                    <span class="flex h-full min-h-9 items-center rounded-lg border border-paper-edge bg-parchment/80 px-2.5 py-1 text-sm font-semibold text-ink wrap-anywhere transition-colors duration-200 peer-checked:border-green peer-checked:bg-green peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold">{{ m.name }}</span>
                </label>
            </div>
        </fieldset>

        <label class="mb-4 flex items-center gap-2 text-sm text-ink">
            <input v-model="confirmed" type="checkbox" />
            I understand the campaign details can't be edited after it starts.
        </label>

        <p v-if="errorMessage" class="mb-3 text-sm text-red" role="alert">{{ errorMessage }}</p>

        <ArcaneButton
            type="button"
            :loading="submitting" :label="submitting ? 'Starting…' : 'Begin the Adventure'"
            intent="warning"
            iconType="material"
            :icon="IconSwords"
            :disabled="!canStart"
            :class="{ 'opacity-50 cursor-not-allowed': !canStart }"
            @click="start"
        />
    </template>
</Panel>
</template>
