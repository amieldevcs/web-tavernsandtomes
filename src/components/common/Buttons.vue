<script setup lang="ts">
    defineProps<{
        href?: string
        color?: string
    }>()
</script>
<template>

    <a href="" class="btn-arcane relative overflow-hidden px-3 py-2 rounded-md font-tavern text-sm font-bold leading-3 tracking-wide"
        :class="`arcane-${color}`">
        <slot />
    </a>

</template>
<style>
.btn-arcane {
    border: 1px solid var(--color-stone);
    color: var(--color-ink);
    background: var(--color-parchment);
    cursor: pointer;

    transition: 0.45s all;
}
.btn-arcane:hover {
  border-color: var(--arcane-color);
  color: #caffff;

  animation: neon-pulse 1s ease-in-out infinite alternate;
}

/* Text glow */
.btn-arcane:hover span {
  text-shadow:
    0 0 2px var(--arcane-color),
    0 0 4px var(--arcane-color),
    0 0 5px var(--arcane-color);
}

</style>