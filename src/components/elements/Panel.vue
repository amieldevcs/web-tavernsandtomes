<script setup lang="ts">
defineOptions({ name: 'UiPanel' })
</script>

<template>
    <div class="border-1 border-leather bg-cream/90 py-5 px-[30px] rounded-lg overflow-hidden">
        <div>
            <slot />
        </div>
    </div>
</template>