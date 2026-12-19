<script setup lang="ts">
import RpgIcon from '@/components/common/RpgIcon.vue';
import { faCoins, faGem, faS, faSun } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import Panel from "@/components/elements/Panel.vue";
import ArcaneButton from '@/components/common/ArcaneButton.vue';
</script>
<template>
    <Panel
            class="" 
            id="session-1">

            <!-- Panel header -->
            <div class="panel-header flex flex-1 items-center flex-row gap-4 mb-5">
                <div class="session-number flex flex-col items-center p-3 border border-gold bg-cedar gap-2 rounded-lg">
                    <h3 class="uppercase font-playfair font-bold text-cream m-0 text-[16px]">Session</h3>
                    <span class="font-playfair font-bold text-[40px] text-cream leading-[1]">25</span>
                </div>

                <div>
                    <h2 class="session-title font-title text-[40px] text-crimson font-bold">The Title</h2>
                    <div class="text-sm text-charcoal/80 font-semibold">
                        <span>Dec 10, 2026</span>
                        <span class="text-gold"> - </span>
                        <span>Clark City Front</span>
                    </div>
                </div>

                <div class="ms-auto">
                    <ArcaneButton label="View" to="/game-sessions/{session_id}" arcane-color="green" icon="blaster" iconType="rpg"/>
                </div>

            </div>
            <!-- end panel -->

            <!-- session summary -->
            <div class="session-summary mb-3">
                <b>Session Summary</b>
                <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.</p>
            </div>
            <!-- end session summary -->

            <!-- achievement summary -->
            <div class="session-summary mb-5 bg-parchment/80 px-3 py-1 rounded-lg flex flex-row items-start gap-2">
                <FontAwesomeIcon :icon="faSun" class="mt-1 text-gold"/>
                <div>
                    <b class="text-gold">
                        <span class="font-quarrel text-[25px] leading-[1]">A</span>chievement <span class="font-quarrel text-[25px] leading-[1]">H</span>ighlight
                    </b>
                    <p class="mb-0">Gor'thar saved the day</p>
                </div>
            </div>
            <!-- end achievement summary -->
            
            <div class="session-information flex flex-row gap-2 border-t-1 border-gold pt-5">
                
                <div class="session-information--item py-1 px-2 border-2 border-almond rounded-xl bg-timber cursor-pointer">
                    
                    <div class="text-cream text-[20px]" data-popover-target="tooltip-characters-session-25">
                        <RpgIcon name="helmet"/>
                        <span class="ms-2 font-tavern">8</span>
                    </div>
                    <div id="tooltip-characters-session-25" role="tooltip" class="
                        absolute z-10 invisible inline-block 
                        text-sm text-light
                        transition-opacity duration-300 
                        bg-charcoal border border-transparent 
                        rounded-base opacity-0">

                        <div class="p-3">
                            Character Present: <span>8</span>
                        </div>

                    </div>
                </div>
                <!-- Session information item -->

                 <div class="session-information--item py-1 px-2 border-2 border-almond rounded-xl bg-timber cursor-pointer">
                    
                    <div class="text-cream text-[20px]" data-popover-target="tooltip-gold-session-25">
                        <FontAwesomeIcon :icon="faCoins"/>
                        <span class="ms-2 font-tavern text-green">+12.500g</span>
                    </div>
                    <div id="tooltip-characters-gold-25" role="tooltip" class="
                        absolute z-10 invisible inline-block 
                        text-sm text-light
                        transition-opacity duration-300 
                        bg-charcoal border border-transparent 
                        rounded-base opacity-0">

                        <div class="p-3">
                            Net Gold (gp): <span class="text-green">+12500g</span>
                        </div>

                    </div>
                </div>
                <!-- Session information item -->

                <div class="session-information--item py-1 px-2 border-2 border-almond rounded-xl bg-timber cursor-pointer">
                    
                    <div class="text-cream text-[20px]" data-popover-target="tooltip-loot-session-25">
                        <FontAwesomeIcon :icon="faGem"/>
                        <span class="ms-2 font-tavern">5</span>
                    </div>
                    <div id="tooltip-characters-loot-25" role="tooltip" class="
                        absolute z-10 invisible inline-block 
                        text-sm text-light
                        transition-opacity duration-300 
                        bg-charcoal border border-transparent 
                        rounded-base opacity-0">

                        <div class="p-3">
                            Total loot items: <span class="text-green">5</span>
                        </div>

                    </div>
                </div>
                <!-- Session information item -->
                
            </div>

        </Panel>
</template>