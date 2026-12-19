<script setup lang="ts">

// import Panel from "@/components/elements/Panel.vue";
import Separator from '@/components/elements/Separator.vue'

import type { Component } from "vue";
import Buttons from '../common/Buttons.vue';

type panelButtons = {
    text: string
    to?: string
    color: string
    icon?: string | Component
}

defineOptions({ name: 'PanelTitle' });


const props = withDefaults(defineProps<{
    imgSrc?: string,
    title: string,
    subTitle?: string,
    buttons?: panelButtons[]
}>(), {
    title: 'Panel Title',
})



</script>

<template>

    <section aria-label="Welcome" class="relative isolate flex min-h-[270px] items-center overflow-hidden rounded-2xl border border-timber bg-dark-brown shadow-[0_12px_32px_#09060463]">
        <img src="@/assets/app/background.jpg" alt="" class="absolute inset-0 -z-20 size-full object-cover object-[62%_49%]">
        <div aria-hidden="true" class="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#110d0cf5_0%,#170f0be8_25%,#1b110cc2_46%,#1d130c25_78%),linear-gradient(0deg,#140d0cbb,transparent_58%)]"></div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-2.5 rounded-xl border border-[#d0a37045]"></div>

        <div class="w-full px-7 py-9 sm:px-11 lg:px-12">
            <div class="flex flex-row flex-wrap">
                <div class="basis-2/3">
                    <small class="text-lg font-playfair uppercase text-yellow">{{ props.subTitle }}</small>
                    <h1 class="text-[35px] font-tavern text-cream font-bold">{{ props.title }}</h1>

                    <Separator />
                </div>
                <!-- end basis -->

                <div v-if="props.imgSrc" class="basis-1/3 items-end flex justify-end items-start">
                    <img :src="props.imgSrc" :alt="props.title" class="rounded-full border-3 border-gold w-[150px] p-3 you-got-the-glow">
                </div>
                <!-- end basis -->
            </div>
        <!-- end flex -->
        </div>
        <!-- end w-full -->

    </section>

</template>

<style scoped>
.you-got-the-glow {
    -webkit-box-shadow:0px 0px 100px 200px rgba(202,143,17,0.3);
    -moz-box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
    box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
}
</style>