<script setup lang="ts">
import logo from '@/assets/logos/tavernsandtomes-gold.png'


defineProps<{
    title: string
    subtitle?: string
}>()
</script>

<template>
    <div class="login-view class min-h-screen items-center justify-center px-4 py-10" id="login-view">
        <div class="w-full max-w-md">

            <img :src="logo" alt="">

            <small v-if="subtitle">{{ subtitle }}</small>
            <h1 class="font-tavern text-almond mb-6 text-3xl font-bold">{{ title }}</h1>

            <div class="text-cream mt-4 text-center text-sm">
                <slot name="footer" />
            </div>

        </div>
        <!-- end w-full -->
    </div>
    <!-- end login view -->
</template>

<style>

.login-view {
    background-image: url('@/assets/app/login_border.webp');
    background-size: contain;
    max-width: 800px;
    width: 100%;
    height: auto;
}

</style> 