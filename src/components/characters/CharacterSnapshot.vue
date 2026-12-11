<script setup lang="ts">

import Separator2 from '@/components/elements/Separator2.vue';

</script>

<template>

    <a class="character-card border-2 border-timber rounded-md bg-brown/20 p-1 relative" href="/">
        <div class=" flex flex-flow flex-row flex-wrap py-2 px-3 border-3 border-timber rounded-md">
            <div class="basis-full mb-5">
                <div class="text-center font-bold font-kings text-almond leading-7 mt-5">
                    <span class="text-[45px]">Gor'thar</span><br>
                    <span class="text-[30px]">Stronghunt</span>
                    <Separator2 padding="py-2"/>
                </div>
            </div>
            <!-- end basis -->
            <div class="basis-full mb-3 relative character-image-container">
                <div class="character-image">
                    <img src="@/assets/app/gorthar.jpg" alt="">
                </div>

                <div class="character-level font-kings">
                    <span class="text-[25px]">13</span>
                </div>
            </div>

            
            <!-- end basis -->
            <div class="basis-full px-2">
                <div class="flex flex-col gap-2">
                    <div>
                        <span class="font-bold text-red font-tavern uppercase">Race:</span> Orc
                    </div>
                    <div>
                        <span class="font-bold text-red font-tavern uppercase">Class:</span> Paladin
                    </div>
                    <div>
                        <span class="font-bold text-red font-tavern uppercase">Subclass:</span> <br />Oath of Redemption
                    </div>
                </div>
            </div>
            <!-- end basis -->
        </div>
        <!-- end flex -->
    </a>

</template>

<style scoped>
.character-card {
    max-width: 250px;
    width: 100%;

}
.character-image {
    border-radius: 50%;
    border: 3px solid var(--color-gold);
    border-radius: 30px;

    max-height: 150px;
    overflow: hidden;
    position: relative;
}
.character-image-container::before {
    content: '';
    position: absolute;
    height: 130px;
    width: 130px;
    background-image: url(@/assets/app/gold-card-ornament.png);
    background-size: contain;
    background-repeat: no-repeat;
    z-index: 10;
    top: -15px;
    left: -20px;
}

.character-image-container::after {
    content: '';
    position: absolute;
    height: 130px;
    width: 130px;
    background-image: url(@/assets/app/gold-card-ornament.png);
    background-size: contain;
    background-repeat: no-repeat;
    z-index: 10;
    bottom: -15px;
    right: -20px;
    transform: rotate(180deg);
}

.character-image img {
    /* border-radius: 50%;
    border: 3px solid var(--color-gold);
    border-radius: 30px; */
}
.character-level {
    position: absolute;
    background: var(--color-red);
    color: var(--color-cream);
    padding: 3px 10px;
    border-radius: 50%;
    bottom: -25px;
    left: 50%;
    translate: -50%;

    border: 3px solid var(--color-gold);
}
</style>