<script setup lang="ts">
import { computed } from 'vue'

// A rules text. They mark headings with stars: "***Spells.*** While holding this staff...". Split
// into plain and bold pieces, so nothing has to be put on the page as HTML.
const props = defineProps<{ text?: string | null; empty?: string }>()

const paragraphs = computed(() => (props.text?.split(/\n+/).filter(Boolean) ?? []).map((line) =>
  line.split(/(\*{2,3}.+?\*{2,3})/).filter(Boolean).map((text) => {
    const bold = /^\*{2,3}(.+?)\*{2,3}$/.exec(text)
    return { text: bold?.[1] ?? text, bold: !!bold }
  })))
</script>

<template>
  <div class="text-sm leading-relaxed text-parchment/90">
    <p v-for="(p, i) in paragraphs" :key="i" class="mb-2 last:mb-0 wrap-anywhere"><component :is="part.bold ? 'b' : 'span'" v-for="(part, n) in p" :key="n">{{ part.text }}</component></p>
    <p v-if="!paragraphs.length && empty" class="text-center text-[#a8977b] italic">{{ empty }}</p>
  </div>
</template>
