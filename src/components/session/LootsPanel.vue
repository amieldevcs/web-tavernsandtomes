<script setup lang="ts">
import GlyphButton from '@/components/common/GlyphButton.vue';
import LootItemEntry from './LootItemEntry.vue';

</script>
<template>
    <div>
        <h3 class="font-tavern text-xl font-bold text-crimson">Loots</h3>
    </div>

    <div class="w-full mb-3 pb-3 border-b-1 border-gold">
        <div class="flex justify-between ">
            <span class="text-sm font-medium text-crimson">Party Gold:</span><span class="text-gold text-sm">100.000gp</span>
        </div>
    </div>

    <div class="loot-ledger flex flex-col gap-5 mb-auto overflow-y-auto min-h-[15rem] bg-parchment/80 p-1">
        
        <LootItemEntry />
        <LootItemEntry />

    </div>
    <!-- end loot ledger -->

    <div class="loot-ledger--add-item mt-5 flex gap-2">
        <div class="basis-3/4">
            <div class="flex gap-1">
                <label class="basis-3/4">
                    <input type="text" name="" id="" placeholder="Item name" class="bg-parchment/80 border border-gold text-sm w-full p-1">
                </label>
                <label class="basis-1/4">
                    <input type="number" name="" id="" placeholder="Qty" class="bg-parchment/80 border border-gold text-sm w-full p-1">
                </label>
            </div>
            <select name="" id="" class="w-full mt-2 text-sm">
                <option>Select Character</option>
                <option>Gor'thar</option>
                <option>Mycella</option>
            </select>
        </div>

        <div class="basis-1/4">
            <label class="mb-2">
                <input type="number" name="" id="" placeholder="Amount" class="bg-parchment/80 border border-gold text-sm w-full p-1">
            </label>
            <GlyphButton label="Add" class="text-sm mt-2"/>
        </div>
        
    </div>
</template>

<style>

</style>