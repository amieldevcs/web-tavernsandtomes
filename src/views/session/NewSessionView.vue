<script setup lang="ts">
import { ref, type Component } from 'vue'
import { RouterLink } from 'vue-router'

import RpgIcon from '@/components/common/RpgIcon.vue';
import sessionImage from "@/assets/icons/ink-gold.png";
import PanelTitle from "@/components/elements/PanelTitle.vue";
import Panel from '@/components/elements/Panel.vue';
import SessionLog from '@/components/session/SessionLog.vue';
import TextField from '@/components/auth/TextField.vue';
import LootsPanel from '@/components/session/LootsPanel.vue';
import SessionToolbar from '@/components/session/SessionToolbar.vue';

const forgottenRealms = ref('');
const realWorldLocation = ref('');

</script>
<template>
    <div class="mb-5 flex gap-3 item-stretch">
        <div class="basis-3/4">
            
            <PanelTitle :img-src="sessionImage" title="Session Name" subTitle="session 26" class="mb-3"/>

            <Panel class="min-h-[28rem] overflow-y-auto">
                <div class="panel-title border-b-1 border-gold pb-5 mb-5 flex justify-between items-center">
                    <h2 class="text-[45px] font-quarrel leading-0 flex items-center">
                        <RpgIcon name="scroll-unfurled" class="text-light me-2"/>
                        Session Logs
                    </h2>

                    <div class="log-counter text-sm font-medium px-2 py-1 rounded bg-gold border border-yellow">
                        <span class="log-counter-count">3</span> <span>Entries</span>
                    </div>
                </div>

                <!-- Session Body -->
                <div class="session-body flex flex-col gap-2 items-center justify-center relative">
                    <ol class="relative border-s border-leather">  
                         <li class="mb-2 ms-6">
                            <div class="absolute w-3 h-3 bg-gold rounded-full mt-1.5 -start-1.5 border border-buffer"></div>
                            <SessionLog/>
                        </li>
                        <li class="mb-2 ms-6">
                            <div class="absolute w-3 h-3 bg-gold rounded-full mt-1.5 -start-1.5 border border-buffer"></div>
                            <SessionLog/>
                        </li>
                    </ol>
                </div>

            </Panel>
        </div>
        
        <div class="basis-1/4">
            <Panel class="mb-3">
                <div>
                    <h3 class="font-tavern text-xl font-bold text-crimson">Session Details</h3>
                </div>

                <div class="mb-2">
                    <span>Characters Present</span> <span>4</span>/<span>5</span>
                </div>
                <div class="flex flex-row flex-wrap gap-2 mb-3">
                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>

                    <label class="relative max-w-full cursor-pointer">
                        <input class="peer sr-only" type="checkbox" />
                        <span class="flex min-h-10 items-center gap-1.5 rounded lg border border-paper-edge bg-parchment/80 px-2.5 text-m font-semibold wrap-anywhere peer-checked:border-gold peer-checked:bg-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visble:outline-offset-2">
                            <RpgIcon name="sword" /> <span>Gor'thar</span>
                        </span>
                    </label>
                </div>  

                <div>
                    <TextField id="in-game-location" label="Forgotten Realms" type="text" v-model="forgottenRealms"/>
                </div>
                <div>
                    <TextField id="real-world-location" label="Real World Location" type="text" v-model="realWorldLocation"/>
                </div>
            </Panel>

            <Panel class="min-h-[28rem]">
                <LootsPanel />
            </Panel>
        </div>
    </div>

    <!-- session logger toolbar -->
    <div class="">
        <SessionToolbar />
    </div>

</template>
<style>

</style>