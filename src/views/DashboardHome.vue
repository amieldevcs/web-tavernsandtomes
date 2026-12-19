<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router'

import { useCampaignStore } from '@/stores/campaign.ts';
import { formatDate } from "@/lib/format";

const campaignStore = useCampaignStore();
const campaign = computed(() => campaignStore.current);

import Separator from '../components/elements/Separator.vue'
import Panel from "../components/elements/Panel.vue";
import SessionTimeline from "../components/elements/SessionTimeline.vue";
import RecentActivityTimeline from "../components/elements/RecentActivityTimeline.vue";
import PanelTitle from "@/components/elements/PanelTitle.vue";

import IconSportsBar from '~icons/material-symbols/SportsBar';
import IconHistoryEdu from '~icons/material-symbols/HistoryEdu';
import RpgIcon from '@/components/common/RpgIcon.vue';
import { faDragon, faFeather } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

import dashboardImage from "@/assets/icons/sign-gold.png";
import PartyMembers from '@/components/campaign/PartyMembers.vue';
import CreateCharacterPanel from '@/components/characters/CreateCharacterPanel.vue';

const adventurer = ref('Adventurer');
// Real party size from the campaign store (falls back to members_count until loaded).
const playerCount = computed(() => campaignStore.memberCount);

</script>
<template>

    <div class="mb-5">
        <PanelTitle :img-src="dashboardImage" :title="`Welcome Back, ${adventurer}`"  subTitle="Tavern Hearth" />
    </div>

    <!-- Only renders when the user has no character in the current campaign. -->
    <div v-if="campaignStore.hasCampaign && !campaignStore.hasCharacter" class="mb-5">
        <CreateCharacterPanel />
    </div>

    <div class="flex flex-row mb-5">
        <div class="w-[100%]">
            <Panel>
                <div class="text-[28px] font-bold font-tavern text-almond flex"><IconSportsBar /> 
                    <div class="ms-2">Your Current Campaign</div>
                </div>

                <Separator padding="px-2 py-1"/>
                
                <!-- Campaign Settings -->
                <div class="mt-3 text-leather">
                    <div class="flex flex-row mb-3 gap-5">
                        <div class="basis-2/3">
                            <!-- <img src="@/assets/app/img-placeholder.jpg" alt="Campaign Placeholder" class="rounded-lg size-36"> -->
                            <h3 class="text-[28px] font-tavern">{{ campaign?.campaign_name }}</h3>
                            <p class="font-island text-[30px] max-w-[600px] leading-8">
                                {{ campaign?.description }}
                            </p>
                        </div>
                        <div class="basis-1/3">
                            <div class="flex items-center justify-between">
                                <a href="#" class="flex flex-col items-center gap-2">
                                    <span class="text-[25px] text-gold"><RpgIcon name="helmet"/></span>{{ playerCount }} {{ playerCount === 1 ? 'Player' : 'Players' }}
                                </a>

                                <a href="#" class="flex flex-col items-center gap-2">
                                    <span class="text-[25px] text-gold"><FontAwesomeIcon :icon="faDragon" /></span> D&D 5e 2014
                                </a>

                                <a href="#" class="flex flex-col items-center gap-2">
                                    <span class="text-[25px] text-gold"><FontAwesomeIcon :icon="faFeather" /></span>Last: Nov 29, 2026
                                </a>

                            </div>
                            <!-- end flex -->
                        </div>
                        <!-- end basis -->
                    </div>
                    <!-- end flex -->

                    <div v-if="campaign" class="mt-2">
                        <PartyMembers variant="chips" />
                    </div>
                </div>
                <!-- end campaign settings -->

            </Panel>
        </div>
    </div>


    <div class="flex flex-row gap-5">
        <div class="basis-1/2">

            <Panel>
                <div class="text-[24px] font-tavern text-almond flex">
                    <IconHistoryEdu /> <div class="ms-2">Recent Notes</div>
                </div>
                
                <!-- <Separator padding="px-2 py-1"/> -->

                <RecentActivityTimeline />

            </Panel>
        </div>

        <div class="basis-1/2">
            <Panel>
                <div class="text-[24px] font-tavern text-almond flex"><IconHistoryEdu /> <div class="ms-2">The Chronicles</div></div>
                <!-- <Separator padding="px-2 py-1"/> -->

                <SessionTimeline />

            </Panel>
        </div>
    </div>
    
</template>

<style></style>
