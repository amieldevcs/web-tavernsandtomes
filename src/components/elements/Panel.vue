<script setup lang="ts">
defineOptions({ name: 'UiPanel' })
</script>

<template>
    <!-- No overflow-hidden: it cuts off open dropdowns and the glow of buttons near the edge.
         min-w-0 lets panels next to each other still shrink. -->
    <div class="parchment-sheet min-w-0 border-1 border-leather py-[15px] px-[20px] rounded-lg">
        <div>
            <slot />
        </div>
    </div>
</template>