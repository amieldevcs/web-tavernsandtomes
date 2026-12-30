<script setup lang="ts">
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import type { ArcaneColor } from '@/lib/intent'

// What you can do with the thing on a card: round icons with their name in a tooltip, in groups.
export interface TomeAction { key: string; label: string; icon: IconDefinition; color: ArcaneColor; active?: boolean; run: () => unknown }
defineProps<{ groups: { label: string; actions: TomeAction[] }[]; disabled?: boolean }>()
</script>

<template>
  <div v-if="groups.length" class="actions">
    <div v-for="group in groups" :key="group.label" class="group" role="group" :aria-label="group.label">
      <span v-for="a in group.actions" :key="a.key" class="action">
        <ArcaneButton
          label="" size="sm" :icon="a.icon" icon-type="fontawesome" :arcane-color="a.color" :aria-label="a.label" :disabled="disabled"
          :active="a.active" @click="a.run()"
        />
        <span class="tip" aria-hidden="true">{{ a.label }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem 0; }
.group { display: flex; gap: 0.4rem; padding: 0 0.8rem; }
.group + .group { border-left: 1px solid #ca901166; }
.action { position: relative; }
.tip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  z-index: 3;
  border: 1px solid var(--color-gold);
  border-radius: 3px;
  background: var(--color-leather);
  padding: 0.1rem 0.5rem;
  color: var(--color-cream);
  font-family: var(--font-tavern);
  font-size: 0.85rem;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0.15s;
}
.action:hover .tip, .action:focus-within .tip { opacity: 1; }
</style>
