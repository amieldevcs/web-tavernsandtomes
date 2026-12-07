<script setup lang="ts">
import logo from '@/assets/logos/tavernsandtomes-gold.png'


defineProps<{
    title: string
    subtitle?: string
}>()
</script>

<template>
    <div class="auth-card-container relative">
        <div class="bg-overlay bg-ink/90"></div>
        <div class="auth-card class items-center justify-center" id="auth-card">
            <div class="w-full max-w-md relative login-form flex justify-center items-center flex-col">

                <!-- <img :src="logo" alt="" width="150"> -->

                <small v-if="subtitle">{{ subtitle }}</small>
                <h1 class="font-kings text-gold mb-6 text-[50px] font-bold text-center">{{ title }}</h1>

                <div class="text-cream mt-4 text-center text-sm">
                    <slot />
                </div>

            </div>
            <!-- end w-full -->
        </div>
        <!-- end login view -->
    </div>
</template>

<style>

.auth-card {
    background-image: url('@/assets/app/login_border.webp');
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center center;
    max-width: 675px;
    width: 100%;
    height: 1000px;
    z-index: 10;
    position: absolute;
}

.bg-overlay {
    max-width: 675px;
    width: 100%;
    height: 1000px;

    border: 1px solid transparent;
    border-radius: 25px;

    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
}

.login-form {
    position: absolute;
    top: 18%;
    left: 50%;
    transform: translate(-50%, 0%);
    width: 100%;
}

</style> 