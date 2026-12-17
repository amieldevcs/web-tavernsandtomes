<script setup lang="ts">
defineOptions({ name: 'UiPanel' })
</script>

<template>
    <div class="parchment-sheet border-1 border-leather py-[15px] px-[20px] rounded-lg overflow-hidden">
        <div>
            <slot />
        </div>
    </div>
</template>