<script setup lang="ts">
import Panel from './Panel.vue';
</script>

<template>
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
</template>