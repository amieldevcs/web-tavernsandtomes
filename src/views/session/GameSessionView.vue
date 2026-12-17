<script setup lang="ts">
import { ref, type Component } from 'vue'
import { RouterLink } from 'vue-router'

import sessionImage from "@/assets/icons/ink-gold.png";
import PanelTitle from "@/components/elements/PanelTitle.vue";
import SessionSummary from '@/components/session/SessionSummary.vue';

import { initFlowbite } from 'flowbite'
import { onMounted } from 'vue'

onMounted( () => {
    initFlowbite();
});

const sessions = [
    {

    }
]
</script>
<template>
    <div class="mb-5">
        <PanelTitle :img-src="sessionImage" title="The Chronicles" subTitle="session journal" />
    </div>


    <div class="all-sessions" id="all-sessions">

        <SessionSummary />

    </div>

</template>
<style>

</style>