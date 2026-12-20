<script setup lang="ts">
import Panel from './Panel.vue';
import ArcaneButton from '../common/ArcaneButton.vue';
import { faDragon } from '@fortawesome/free-solid-svg-icons'
import IconHistoryEdu from '~icons/material-symbols/HistoryEdu';
</script>

<template>
    <Panel>
        <div class="text-[24px] font-tavern text-almond flex">
            <div class="ms-2">Quick Actions</div>
        </div>

        <Separator padding="px-2 py-1 mb-5"/>

        <div class="flex flex-col w-full">
            <ArcaneButton to="/" label="Log a Session" intent="success" icon="vial" iconType="rpg" class="mb-3"/>
            <ArcaneButton to="/" label="Create Quest" intent="success" tone="blue" :icon="faDragon" iconType="fontawesome" class="mb-3"/>
            <ArcaneButton label="Add NPC" intent="secondary" :icon="IconHistoryEdu" iconType="material" class="mb-3"/>
            <ArcaneButton label="Add Notes" intent="secondary" tone="purple" :icon="IconHistoryEdu" iconType="material" class="mb-3"/>
        </div>
    </Panel>
</template>