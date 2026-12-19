<script setup lang="ts">

import { ref, type Component } from 'vue'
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
import GlyphButton from '@/components/common/GlyphButton.vue';
import QuickAction from '@/components/elements/QuickAction.vue';
import SessionSummary from '@/components/session/LastSessionSummary.vue';

import {onMounted} from 'vue';
import api from '@/api/client';

import { useCampaignStore } from '@/stores/campaign.ts';

const campaign = useCampaignStore();

const buttons = [{
    text: 'Start Campaign',
    icon: IconShield,
    color: 'red'
}]

</script>

<template>

    <div class="mb-5">
        <PanelTitle :img-src="campaignImage" :title="campaign.current?.campaign_name ?? ''" subTitle="Adventures & Saga" :buttons="buttons" />
        <!-- 
        TODO: 
        - Party Members overview + number of characters
        - Current Number of sessions overview
        
        -->
    </div>

    <div v-if="campaign.hasCampaign && campaign.current?.is_admin" class="mb-5">
        <!-- only show if it's admin -->
        <Panel>
            <div class="flex flex-row flex-wrap gap-2">

                <GlyphButton
                    label="New Campaign"
                    to="/campaign/new"
                    iconType="material"
                    :icon="IconShield"
                    arcaneColor="blue"
                />

                <GlyphButton
                    label="Edit Campaign"
                    to="/campaign/new"
                    iconType="material"
                    :icon="IconShield"
                    arcaneColor="blue"
                />

                <GlyphButton
                    label="Invite Players"
                    to="/campaign/new"
                    iconType="material"
                    :icon="IconShield"
                    arcaneColor="blue"
                />
            </div>
        </Panel>
    </div>

    <div class="flex flex-row gap-5">
        <div class="basis-3/4">
            <SessionSummary />
        </div>
        <!-- end basis -->

        <div class="basis-1/4">
            <QuickAction />
        </div>
        <!-- end basis -->
    </div>
    


</template>

<style></style>