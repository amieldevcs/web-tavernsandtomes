<script setup lang="ts">
defineOptions({ name: 'UiPanel' })
</script>

<template>
    <div class="border-1 border-leather bg-linear-to-r from-almond/90 from-1 via-parchment/90 via-50% to-almond to-90% py-5 px-[30px] rounded-lg">
        <div>
            <slot />
        </div>
    </div>
</template>