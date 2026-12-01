<script setup lang="ts">

import { ref, type Component } from 'vue'
import Panel from "../components/elements/Panel.vue";
import Separator from '../components/elements/Separator.vue'

import IconBolt from '~icons/material-symbols/Bolt'
import IconDraw from '~icons/material-symbols/Draw'
import IconNote from '~icons/material-symbols/Note'
import IconFace  from '~icons/material-symbols/Face'
import IconShield  from '~icons/material-symbols/Shield'

import CharacterSnapshot from '@/components/elements/CharacterSnapshot.vue';

let campaignName = ref('Campaign Name');

</script>

<template>

    <div class="mb-5">
        <Panel>
            <div class="flex flex-row flex-wrap">
                <div class="basis-2/3">
                    <small class="text-lg font-tavern uppercase text-gold">Adventures & Sagas</small>
                    <h1 class="text-[35px] font-tavern text-almond font-bold"><span>{{ campaignName }}</span></h1>

                    <Separator />

                    <div class="flex gap-2">
                        <a href="" class="mb-3 text-white bg-ink hover:bg-crimson rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                            <IconDraw /> <span>Edit Campaign</span>
                        </a>
                    </div>
                </div>

                <div class="basis-1/3 items-end flex justify-end items-start">
                    <img src="@/assets/icons/lamp-gold.png" alt="Lamp" class="rounded-full border-3 border-gold w-[150px] p-3">
                </div>
            </div>
        </Panel>
    </div>


    <div class="flex flex-row gap-5">
        <div class="basis-3/4">
            <Panel>
                <div class="text-[24px] text-almond flex items-center">
                    <IconShield /> 
                    <div class="ms-1">
                        <span class="font-tavern">Guild:</span> <span>Dyowa Unchained</span>
                    </div>
                </div>

                <Separator padding="px-2 py-1 mb-10"/>

                <div class="flex flex-row flex-wrap gap-3">
                    <CharacterSnapshot />
                    <CharacterSnapshot />
                    <CharacterSnapshot />
                    <CharacterSnapshot />
                    <CharacterSnapshot />
                    <CharacterSnapshot />
                </div>
            </Panel>
        </div>
        <!-- end basis -->

        <div class="basis-1/4">
            <Panel>
                <div class="text-[24px] font-tavern text-almond flex">
                    <IconBolt /> 
                    <div class="ms-2">Quick Actions</div>
                </div>

                <Separator padding="px-2 py-1 mb-5"/>

                <div class="flex flex-col w-full">
                    <a href="" class="mb-3 text-white bg-red hover:bg-crimson rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                        <IconDraw /> <span>Log a Session</span>
                    </a>
                    <a href="" class="mb-3 text-white bg-red hover:bg-crimson rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                        <IconNote /><span>Create Quest</span>
                    </a>
                    <a href="" class="mb-3 text-white bg-red hover:bg-crimson rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                        <IconFace /><span>Add NPC</span>
                    </a>
                </div>
            </Panel>
        </div>
        <!-- end basis -->
    </div>
    


</template>

<style></style>