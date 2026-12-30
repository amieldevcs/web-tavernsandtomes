<script setup lang="ts">
// The turning ring of a button that is busy. As big as the text around it. Decorative: the
// button's own label ("Saving…") and aria-busy say it to screen readers.
</script>

<template>
  <svg class="spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" opacity="0.3" />
    <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.spinner { display: inline-block; flex: none; width: 1em; height: 1em; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 3s; } }
</style>
