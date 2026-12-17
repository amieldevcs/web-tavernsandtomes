<script setup lang="ts">

import { faAddressBook } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

import Badge from '../common/Badge.vue';
import Avatar from '../common/Avatar.vue';

defineProps({

});
</script>
<template>
    <div class="p-2 flex flex-row items-start rounded-md bg-parchment/40">
        <div class="w-full flex justify-between">
            <div class="flex items-start">
                <div class="avatar me-4">
                    <Avatar />
                </div>
                <div class="session-entry max-w-[600px]">
                    <div class="session-entry--user mb-2">
                        <span class="me-2">Gor'thar —</span>
                        <Badge label="Looted" color="purple" :icon="faAddressBook" iconType="fontawesome"/>
                        <a class="ms-2 item-looted font-medium rarity-uncommon text-almond cursor-pointer hover:underline">
                            Warhammer
                        </a>
                    </div>
                    <p class="font-bold text-sm text-cedar">Notes:</p>
                    <p class="entry text-sm">
                        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                    </p>
                </div>
            </div>
            <div class="session-logged-time">
                <span class="text-sm tracking-wider">1:30 PM</span>
            </div>
        </div>
    </div>
</template>
<style>
</style>