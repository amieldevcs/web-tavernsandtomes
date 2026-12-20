<script setup lang="ts">

import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import Panel from "../components/elements/Panel.vue";
import PanelTitle from "@/components/elements/PanelTitle.vue";
import Separator from '../components/elements/Separator.vue'

import IconBolt from '~icons/material-symbols/Bolt'
import IconDraw from '~icons/material-symbols/Draw'
import IconNote from '~icons/material-symbols/Note'
import IconFace  from '~icons/material-symbols/Face'
import IconShield  from '~icons/material-symbols/Shield'

import campaignImage from "@/assets/icons/lamp-gold.png";
import CharacterSnapshot from '@/components/characters/CharacterSnapshot.vue';
import QuickAction from '@/components/elements/QuickAction.vue';
import SessionSummary from '@/components/session/LastSessionSummary.vue';
import PartyMembers from '@/components/campaign/PartyMembers.vue';
import StartCampaignPanel from '@/components/campaign/StartCampaignPanel.vue';
import CreateCharacterPanel from '@/components/characters/CreateCharacterPanel.vue';
import IconSwords from '~icons/material-symbols/Swords'
import IconEdit from '~icons/material-symbols/EditSquare'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'

import {onMounted} from 'vue';
import api from '@/api/client';

import { useCampaignStore } from '@/stores/campaign.ts';
import type { PanelTitleSettings } from '@/types/panelTitle';

const campaign = useCampaignStore();

// Start Campaign opens the panel above the content instead of a page of its own.
const showStart = ref(false)

// Started: re-read the campaign (is_started, DM, dates) and the party (the DM's role changed).
async function onStarted() {
    showStart.value = false
    await campaign.refresh()
    await campaign.loadMembers(true)
}

// Banner actions. Same rule as the old admin panel: only campaign admins see them.
// (The API still enforces this; hiding just avoids buttons that would 403.)
// computed() so Start Campaign disappears the moment the campaign is started.
const titleSettings = computed<PanelTitleSettings>(() => ({
    roles: ['admin'],
    buttons: [
        // First choice until the campaign starts, then gone.
        ...(campaign.current && !campaign.current.is_started
            ? [{ label: 'Start Campaign', variant: 'arcane' as const, icon: IconSwords, intent: 'warning' as const, onClick: () => { showStart.value = true } }]
            : []),
        { label: 'Edit Campaign', variant: 'glyph', to: { name: 'campaign-edit' }, icon: IconEdit, intent: 'secondary' },
        { label: 'Invite Players', variant: 'glyph', to: { name: 'campaign-invite' }, icon: IconPersonAdd, intent: 'secondary', tone: 'cyan' },
        { label: 'New Campaign', variant: 'glyph', to: { name: 'campaign-new' }, icon: IconShield, intent: 'success' },
    ],
}))

</script>

<template>

    <div class="mb-5">
        <PanelTitle :img-src="campaignImage" :title="campaign.current?.campaign_name ?? ''" subTitle="Adventures & Saga" :settings="titleSettings" />
        <!-- 
        TODO: 
        - Party Members overview + number of characters
        - Current Number of sessions overview
        
        -->
    </div>

    <div v-if="showStart && campaign.current && !campaign.current.is_started" class="mb-5">
        <StartCampaignPanel :campaign="campaign.current" @started="onStarted" @close="showStart = false" />
    </div>

    <!-- Only renders when the user has no character in the current campaign. -->
    <div v-if="campaign.hasCampaign && !campaign.hasCharacter" class="mb-5">
        <CreateCharacterPanel />
    </div>

    <div class="flex flex-row gap-5">
        <div class="basis-3/4">
            <SessionSummary />
        </div>
        <!-- end basis -->

        <div class="basis-1/4 flex flex-col gap-5">
            <Panel v-if="campaign.hasCampaign">
                <h3 class="font-tavern text-xl font-bold text-almond mb-2">
                    Party <span class="text-sm text-stone">({{ campaign.memberCount }})</span>
                </h3>
                <PartyMembers variant="rows" />
            </Panel>
            <QuickAction />
        </div>
        <!-- end basis -->
    </div>
    


</template>

<style></style>