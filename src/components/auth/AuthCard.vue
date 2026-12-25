<script setup lang="ts">
import logo from '@/assets/logos/tavernsandtomes-gold.png'


defineProps<{
    title: string   
    subtitle?: string
    // Let the frame grow with its content instead of keeping a fixed height (long forms, phones).
    grow?: boolean
}>()
</script>

<template>
    <div class="auth-card-container relative" :class="{ 'is-growing': grow }">
        <!-- the login is a 3-layer design. 1st layer the overlay, 2nd layer is the border, top most is the login form -->

        <div class="auth-card w-full" id="auth-card">
            <div class="w-[80%] max-w-md mx-auto">

                <!-- <img :src="logo" alt="" width="150"> -->

                <small v-if="subtitle">{{ subtitle }}</small>
                <h1 class="font-kings text-gold mb-6 text-[30px] font-bold text-center tracking-widest">{{ title }}</h1>

                <div class="text-cream mt-0 text-center w-full">
                    <slot />
                </div>

                <div class="text-cream mt-4 text-center text-sm">
                    <slot name="footer" />
                </div>

            </div>
            <!-- end w-full -->
        </div>
        <!-- end Auth card -->

        <div class="login-border">
            <img src="@/assets/app/login_border.png" alt="login border">
        </div>
        <!-- login border -->
        <div class="bg-overlay bg-ink/90"></div>
        <!-- background overlay -->
    </div>
    <!-- end auth card container -->
</template>

<style>

.auth-card-container {
    max-width: 435px;
    max-height: 645px;
}

.login-border {
    width: 100%;
    height: 100%;
    position: relative;
    z-index: 1;
    user-select: none;
    -webkit-user-drag: none;    
}

.auth-card {
    position: absolute;
    top: 10%;
    /* left: 10%; */
    z-index: 10;
}



/* Growing: the content decides the height (never less than the frame's own shape) and the
   frame stretches behind it. Normally it is the other way around. */
.auth-card-container.is-growing {
    width: 100%;
    max-height: none;
    aspect-ratio: 435 / 645;
}
.is-growing .auth-card {
    position: relative;
    top: 0;
    padding: 64px 0 56px;
}
.is-growing .login-border {
    position: absolute;
    inset: 0;
}
.is-growing .login-border img {
    width: 100%;
    height: 100%;
}

.bg-overlay {
    width: 100%;
    height: 100%;

    border: 1px solid transparent;
    border-radius: 25px;

    position: absolute;
    top: 0;
    right: 0;
    z-index: -1;
}

</style> 