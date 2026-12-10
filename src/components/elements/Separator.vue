<script setup lang="ts">
defineOptions({ name: 'UiSeparator' })

const props = defineProps<{
  class?: string
}>()
</script>

<template>
  <div class="separator">
    <img
      src="@/assets/app/divider-2.png"
      alt=""
      class="w-[220px] py-5"
      :class="[props.class]"
    />
  </div>
</template>
