<script setup lang="ts">
import Panel from '@/components/elements/Panel.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import { useCampaignStore } from '@/stores/campaign'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'

// Shows only when the user is in a campaign but has no character in it yet.
// The parent just drops it in; the panel decides on its own whether to render.
const campaign = useCampaignStore()
</script>

<template>
<Panel v-if="campaign.hasCampaign && !campaign.hasCharacter">
    <div class="flex flex-wrap items-center gap-4">
        <div class="flex-1 min-w-[220px]">
            <h3 class="font-tavern text-xl font-bold text-almond">No hero at this table yet</h3>
            <p class="mt-1 text-sm text-ink">
                You don't have a character in <span class="font-semibold">{{ campaign.current?.campaign_name }}</span>.
                Create one to join the adventure.
            </p>
        </div>
        <GlyphButton
            label="Create Character"
            arcaneColor="green"
            iconType="material"
            :icon="IconPersonAdd"
            :to="{ name: 'character-new' }"
        />
    </div>
</Panel>
</template>
