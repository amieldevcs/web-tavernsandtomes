<script setup lang="ts">

import { ref, type Component } from 'vue'
import Panel from "@/components/elements/Panel.vue";


const campaign_name = ref('');
const campaign_description = ref('');
const campaign_ruleset = ref('')


const campaignSubmit = () => {
    /**
     * Data
     * campaign_name
     * ruleset
     * created_by
     * assigned dungeon master
     * start date
     * 
     */

     // create API request
}


</script>
<template>

<div class="mb-5 max-w-[800px] w-full mx-auto">
    <Panel>
        <form @submit="campaignSubmit" class="mx-auto">
            <div class="relative z-0 w-full mb-5 group">
                <input type="text" name="campaign_name" v-model="campaign_name" id="campaign_name" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer" placeholder=" " required />
                <label for="campaign_name" class="absolute text-body font-tavern font-bold text-red duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Campaign Name</label>
            </div>

            <div class="relative z-0 w-full mb-5 group">
                <textarea type="text" name="campaign_description" v-model="campaign_description" id="campaign_description" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer" placeholder=" " required></textarea>
                <label for="campaign_description" class="absolute text-body font-tavern font-bold text-red duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Description</label>
            </div>

            <div class="relative z-0 w-full mb-5 group">
                <select type="text" v-model="campaign_ruleset" name="campaign_ruleset" id="campaign_ruleset" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer" placeholder=" " required>
                    <option value="">2014</option>
                    <option value="">2024</option>
                </select>
                <label for="campaign_ruleset" class="absolute text-body font-tavern font-bold text-red duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Ruleset</label>
            </div>
            
            <button type="submit" class="text-white bg-jade hover:bg-moss rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                Create Campaign
            </button>
        </form>
    </Panel>
</div>

</template>

<style>

</style>