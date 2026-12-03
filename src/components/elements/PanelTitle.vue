<script setup lang="ts">

import Panel from "@/components/elements/Panel.vue";
import Separator from '@/components/elements/Separator.vue'

import {defineProps} from "vue";

defineOptions({ name: 'PanelTitle' });


const props = withDefaults(defineProps<{
    imgSrc?: string,
    title: string,
    subTitle?: string
}>(), {
    title: 'Panel Title',
})


</script>

<template>
<Panel>
    <div class="flex flex-row flex-wrap">
        <div class="basis-2/3">
            <small class="text-lg font-tavern uppercase text-gold">{{ props.subTitle }}</small>
            <h1 class="text-[35px] font-tavern text-almond font-bold">{{ props.title }}</h1>

            <Separator />
        </div>
        <!-- end basis -->

        <div v-if="props.imgSrc" class="basis-1/3 items-end flex justify-end items-start">
            <img :src="props.imgSrc" :alt="props.title" class="rounded-full border-3 border-gold w-[150px] p-3 you-got-the-glow">
        </div>
        <!-- end basis -->
    </div>
    <!-- end flex -->
</Panel>
</template>

<style scoped>
.you-got-the-glow {
    -webkit-box-shadow:0px 0px 100px 200px rgba(202,143,17,0.3);
    -moz-box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
    box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
}
</style>