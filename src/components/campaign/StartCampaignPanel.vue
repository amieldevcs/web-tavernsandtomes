<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import Panel from '@/components/elements/Panel.vue'
import Separator from '@/components/elements/Separator.vue'
import { fetchMembers, startCampaign } from '@/api/campaign'
import type {Campaign, CampaignMember } from '@/types/campaign'

const props = defineProps<{ campaign: Campaign }>()
// the parent decide what to refresh after a start, we only announce what happened
const emit = defineEmits<{ (e: 'started'): void }>()

const members = ref<CampaignMember[]>([])
const loading = ref(true)
const loadError = ref(false)

const confirmed = ref(false)
const dungeonMasterId = ref<number | ''>('')
const submitting = ref(false)
const errorMessage = ref('')

const canStart = computed(() => confirmed.value && dungeonMasterId.value !== '' && !submitting.value )


async function start() {
    if( !canStart.value || dungeonMasterId.value === '' ) return

    submitting.value = true
    errorMessage.value = ''

    try {
        await startCampaign( props.campaign.campaign_id, {
            assigned_dungeon_master: dungeonMasterId.value
        })
    } catch(e) {
        // Show the API's own message when there is one
        errorMessage.value = (axios.isAxiosError(e) && e.response?.data?.message) || 'Could not start the campaign. Please try again'
    } finally {
        submitting.value = false
    }
}

</script>

<template>
<!-- TODO: Template to start the campaign -->
</template>