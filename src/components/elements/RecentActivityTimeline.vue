<script setup lang="ts">

import IconCasino from '~icons/material-symbols/Casino';

</script>

<template>
    <div class="bg-transparent mb-4">
        <ol class="divide-y divide-default">
            <li>
                <a href="#" class="items-center block p-3 sm:flex">
                    <div class="text-body">
                        <div class="text-base font-normal mb-1"><span class="font-medium text-heading">Gor'thar Stronghunt</span> attacked <span class="font-medium text-heading">Goblin</span></div>
                        <div class="text-sm font-normal mb-2 flex flex-row gap-1 items-center">
                            <IconCasino />Rolled {20}: 42 damage
                        </div>
                       
                    </div>
                </a>
            </li>
            <li>
                <a href="#" class="items-center block p-3 sm:flex">
                    <div>
                        <div class="text-base font-normal text-body mb-2"><span class="font-medium text-heading">Morrigan Thornwood</span> react to <span class="font-medium text-heading">Gor'thar's</span> comment</div>
                    </div>
                </a>
            </li>
            <li>
                <a href="#" class="items-center block p-3 sm:flex">
                    <div class="text-body">
                        <div class="text-base font-normal mb-1"><span class="font-medium text-heading">Alysane Pendragon</span> went to <span class="font-medium text-heading">D&D Heaven</span></div>
                    </div>
                </a>
            </li>
            <li>
                <a href="#" class="items-center block p-3 sm:flex">
                    <div class="text-body">
                        <div class="text-base font-normal mb-1"><span class="font-medium text-heading">Vertha Volutus</span> casts <span class="font-medium text-heading">Fireball</span></div>
                        <div class="text-sm font-normal mb-2 flex flex-row gap-1 items-center">
                            <IconCasino />Rolled {1}: Missed
                        </div>
                    </div>
                </a>
            </li>
        </ol>
    </div>
</template>

<style scoped>

</style>