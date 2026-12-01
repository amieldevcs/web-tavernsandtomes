<script setup lang="ts">

import {ref} from "vue";

const gameSessions = ref({});

</script>
<template>
    <div class="p-5 bg-transparent mb-4">
        
        <ol class="relative border-s border-default">                  
            <li class="mb-10 ms-4">
                <div class="absolute w-3 h-3 bg-gold rounded-full mt-1.5 -start-1.5 border border-gold"></div>
                <time class="text-sm font-normal leading-none text-body">November 2026</time>
                <h3 class="text-lg font-semibold font-tavern text-heading my-2">Lorem Ipsum Dolor Sit Amet</h3>
                <p class="mb-4 text-base font-normal text-body">Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam</p>
            </li>
            <li class="mb-10 ms-4">
                <div class="absolute w-3 h-3 bg-jade rounded-full mt-1.5 -start-1.5 border border-jade"></div>
                <time class="text-sm font-normal leading-none text-body">October 2026</time>
                <h3 class="text-lg font-semibold font-tavern text-heading my-2">Duis aute irure dolor in reprehenderit</h3>
                <p class="text-base font-normal text-body">Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."</p>
            </li>
            <li class="ms-4">
                <div class="absolute w-3 h-3 bg-timber rounded-full mt-1.5 -start-1.5 border border-timber"></div>
                <time class="mb-1 text-sm font-normal leading-none text-body">September 2026</time>
                <h3 class="text-lg font-semibold font-tavern text-heading my-2">Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam</h3>
                <p class="text-base font-normal text-body">Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?</p>
            </li>
        </ol>


    </div>
</template>
<style>

</style>