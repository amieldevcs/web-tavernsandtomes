<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faDAndD } from '@fortawesome/free-brands-svg-icons'
import RpgIcon from '@/components/common/RpgIcon.vue'

// An rpg-awesome icon by name, plus 'dnd': the D&D logo that stands for "just an item". rpg-awesome
// doesn't have it, Font Awesome does.
defineProps<{ name: string }>()
</script>

<template>
  <FontAwesomeIcon v-if="name === 'dnd'" :icon="faDAndD" />
  <RpgIcon v-else :name="name" />
</template>
