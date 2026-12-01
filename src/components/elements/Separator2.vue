<script setup lang="ts">
defineOptions({ name: 'UiSeparator2' })

const props = withDefaults(defineProps<{
  rotation?: string
  padding?: string
}>(), {
  padding: 'px-3 py-5',
})
</script>

<template>
  <div class="separator">
    <img
      src="@/assets/app/divider.png"
      alt=""
      class="w-[220px] mx-auto"
      :class="[props.rotation, props.padding]"
    />
  </div>
</template>
