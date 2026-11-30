<script setup lang="ts">
import Separator from '../components/elements/Separator.vue'
import Panel from "../components/elements/Panel.vue";
import { ref } from 'vue';
import IconSportsBar from '~icons/material-symbols/SportsBar';
import IconHistoryEdu from '~icons/material-symbols/HistoryEdu';
import IconSupervisorAccount from '~icons/material-symbols/SupervisorAccount';
import IconAutoStories from '~icons/material-symbols/AutoStories';
import IconEvent from '~icons/material-symbols/Event';

let adventurer = ref('Adventurer');
const campaignName = ref('Current Campaign')
let playerCount = ref(5);
const campaignBg = ref('@/assets/logos/tavernsandtomes-colored.png');

</script>
<template>

    <div class="mb-5">
        <Panel>
            <small class="text-lg font-tavern uppercase text-gold"> tavern hearth</small>
            <h1 class="text-[35px] font-tavern text-yellow font-bold">Welcome Back, <span>{{ adventurer }}</span></h1>

            <Separator />
        </Panel>
    </div>


    <div class="flex flex-row gap-5">
        <div class="basis-1/2">
            <Panel>
                <div class="text-[24px] font-tavern text-yellow flex"><IconSportsBar /> <div class="ms-2">{{ campaignName }}</div></div>
                <Separator padding="px-2 py-1"/>
                
                <!-- Campaign Settings -->
                <div class="mt-3">
                    <div class="flex flex-row mb-3 gap-5">
                        <div class="basis-1/3">
                            <img src="@/assets/app/img-placeholder.jpg" alt="Campaign Placeholder" class="rounded-lg">
                        </div>
                        <div class="basis-2/3">
                            <h3 class="text-[28px] font-tavern">Test Campaign</h3>
                            <p class="font-jim text-[20px]">
                                Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                            </p>
                        </div>
                    </div>

                    <div class="flex items-center gap-6">
                        <a class="flex items-center gap-2">
                            <span class="text-[25px] text-gold"><IconSupervisorAccount /></span>{{ playerCount }} Players
                        </a>

                        <a href="" class="flex items-center gap-2">
                            <span class="text-[25px] text-crimson"><IconAutoStories /></span> D&D 5e
                        </a>

                        <a href="" class="flex items-center gap-2">
                            <span class="text-[25px] text-moss"><IconEvent /></span> Last Session: Nov 29, 2026
                        </a>

                    </div>

                </div>

            </Panel>
        </div>

        <div class="basis-1/2">
            <Panel>
                <div class="text-[24px] font-tavern text-yellow flex"><IconHistoryEdu /> <div class="ms-2">The Chronicles</div></div>
                <Separator padding="px-2 py-1"/>
            </Panel>
        </div>
    </div>
    
</template>

<style></style>
