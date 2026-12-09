<script setup lang="ts">
import { onBeforeMount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'

import IconExpandMore from '~icons/material-symbols/ExpandMore'
import IconCheck from '~icons/material-symbols/Check'
import IconAdd from '~icons/material-symbols/Add'

const store = useCampaignStore;

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const errorMessage = ref('')

async function toggle() {
  open.value = !open.value
  if (open.value) await store.loadCampaigns()
}

async function choose( campaignId: string ) {
    errorMessage.value = ''
    try {
        await store.setCurrent(campaignId)
        open.value = false
    } catch {
        errorMessage.value = 'Could not switch campaign. Please try again'
    }
}


</script>

<template>
<!-- TODO: Create template switcher -->
</template>