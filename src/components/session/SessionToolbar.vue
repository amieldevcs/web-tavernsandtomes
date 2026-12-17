<script setup lang="ts">
import GlyphButton from '../common/GlyphButton.vue';
import ArcaneButton from '../common/ArcaneButton.vue';
import { 
    faMapLocationDot,
    faToolbox,
    faDiceSix,
    faPencil
 } from '@fortawesome/free-solid-svg-icons'
</script>
<template>
    <nav class="bg-leather/80 border-t border-gold fixed end-0 bottom-0 z-20 w-[82vw] min-h-[17rem]">
        <div class="mx-auto flex max-w-screen flex-wrap items-center justify-between py-2 px-1">

            <div class="flex gap-2">
                <ArcaneButton label="Travel" arcaneColor="blue" :icon="faMapLocationDot" iconType="fontawesome" class="mb-3 text-"/>
                <ArcaneButton label="Loot" arcaneColor="red" :icon="faToolbox" iconType="fontawesome" class="mb-3"/>
                <ArcaneButton label="Skill Check" arcaneColor="green" :icon="faDiceSix" iconType="fontawesome" class="mb-3"/>
                <ArcaneButton label="Note" arcaneColor="blue" :icon="faPencil" iconType="fontawesome" class="mb-3"/>
            </div>

            <div class="flex gap-2">
                <GlyphButton
                    label="Short Rest"  
                    iconType="rpg"
                    icon="vial"
                    arcaneColor="green"
                />
                <GlyphButton
                    label="Long Rest"
                    iconType="rpg"
                    icon="campfire"
                    arcaneColor="lime"
                />
                <GlyphButton
                    label="Roll Initiative"                    
                    iconType="rpg"
                    icon="crossed-swords"
                    arcaneColor="red"
                />
            </div>

        </div>
    </nav>
</template>

<style>

</style>