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

import {onMounted} from 'vue';
import api from '@/api/client';

import { useCampaignStore } from '@/stores/campaign.ts';

const campaign = useCampaignStore();

console.log(campaign.current?.campaign_name);


const buttons = [{
    text: 'Start Campaign',
    icon: IconShield,
    color: 'red'
}]

</script>

<template>

    <div v-if="campaign.hasCampaign && campaign.current?.is_admin" class="mb-5">
        <Panel>
            <div class="flex flex-row flex-wrap">
                <RouterLink to="/campaign/new" class="text-white bg-blue hover:bg-cyan rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                    New Campaign
                </RouterLink>
            </div>
        </Panel>
    </div>

    <div class="mb-5">
        <PanelTitle :img-src="campaignImage" :title="campaign.current.campaign_name" subTitle="Adventures & Saga" :buttons="buttons" />
    </div>

    <div class="flex flex-row gap-5">
        <div class="basis-3/4">
            
        </div>
        <!-- end basis -->

        <div class="basis-1/4">
            
        </div>
        <!-- end basis -->
    </div>
    


</template>

<style></style>