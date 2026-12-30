<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { navIcon, useNavLinks, type NavLink } from '@/composables/useNavLinks'
import { useUiStore } from '@/stores/ui'

// The main menu on phones, instead of the sidebar. The character sheet is in the middle and
// bigger. No Adventurer's Hall here.
const ORDER: NavLink['key'][] = ['campaign', 'sessions', 'characters', 'inventory', 'spells']

const route = useRoute()
const ui = useUiStore()
const all = useNavLinks()
const links = computed(() => ORDER.map((key) => all.value.find((l) => l.key === key)!))

function isActive(link: NavLink) {
  const base = link.activeBase ?? link.to
  return route.path === base || route.path.startsWith(`${base}/`)
}
</script>

<template>
  <nav class="bottom-nav" :class="{ away: ui.barsHidden }" aria-label="Main menu" @focusin="ui.barsHidden = false">
    <RouterLink
      v-for="link in links" :key="link.key" :to="link.to" class="link"
      :class="[`arcane-${link.color}`, { 'is-active': isActive(link), 'is-middle': link.key === 'characters' }]"
      :aria-current="isActive(link) ? 'page' : undefined"
    >
      <span class="icon"><img :src="navIcon(link)" alt="" /></span>
      <span class="text">{{ link.short }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  inset: auto 0 0;
  z-index: 30;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  height: var(--bottom-nav);
  padding-inline: 0.25rem;
  border-top: 1px solid var(--color-gold);
  background: var(--color-element-base);
  transition: translate 0.3s;
}
/* 1rem more: the middle icon sticks out. */
.away { translate: 0 calc(100% + 1rem); }
/* From md on there is the sidebar. */
@media (min-width: 768px) {
  .bottom-nav { display: none; }
}

.link {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 0.3rem;
  padding-bottom: 0.4rem;
  color: var(--color-stone);
}
.link:focus-visible { outline: 2px solid var(--color-gold); outline-offset: -3px; }

.icon {
  position: relative;
  display: grid;
  width: 1.5rem;
  height: 1.5rem;
  place-items: center;
  isolation: isolate;
}
.icon img { width: 1.35rem; height: 1.35rem; object-fit: contain; }
/* The diamond of the sidebar's icons: only behind the page you are on, and behind the middle one. */
.icon::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border: 1px solid transparent;
  border-radius: 2px;
  transform: rotate(45deg);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.text { font-size: 0.65rem; font-weight: 600; line-height: 1; }

.is-active { color: var(--color-cream); }
.is-active .icon::before {
  border-color: var(--arcane-color);
  background: color-mix(in srgb, var(--arcane-color) 20%, var(--color-element-base));
  box-shadow: 0 0 8px color-mix(in srgb, var(--arcane-color) 60%, transparent);
}
.is-active .text { text-shadow: 0 0 10px var(--arcane-color); }

/* The character sheet: bigger, and sticking out above the bar. */
.is-middle .icon { width: 2.3rem; height: 2.3rem; margin-bottom: 0.3rem; }
.is-middle .icon img { width: 1.9rem; height: 1.9rem; }
.is-middle .icon::before { border-color: var(--color-gold); background: var(--color-leather); }
.is-middle.is-active .icon::before { border-color: var(--arcane-color); }

.icon { transition: scale 0.15s; }
.link:active .icon { scale: 0.85; }
.is-active .icon { animation: pop 0.35s ease-out; }
@keyframes pop {
  40% { transform: translateY(-4px) scale(1.12); }
}
@media (prefers-reduced-motion: reduce) {
  .bottom-nav, .icon { transition: none; }
  .is-active .icon { animation: none; }
}
</style>
