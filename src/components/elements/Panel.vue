<script setup lang="ts">
defineOptions({ name: 'UiPanel' })
</script>

<template>
    <div class="parchment-sheet border-1 border-leather py-5 px-[30px] rounded-lg overflow-hidden">
        <div>
            <slot />
        </div>
    </div>
</template>