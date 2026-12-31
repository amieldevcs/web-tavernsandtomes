<script setup lang="ts">
import { ref, useId, watch, onMounted } from 'vue'

// The app's modal: a leather sheet in a stepped gold frame, with the title between two diamonds
// and a diamond to close it. Uses the native <dialog>: showModal() gives us the backdrop, focus
// trapping and Esc-to-close for free.
const open = defineModel<boolean>('open', { required: true })
withDefaults(defineProps<{ title: string; size?: 'sm' | 'md' | 'lg' | 'full' }>(), { size: 'md' })

const id = useId()
const dialog = ref<HTMLDialogElement | null>(null)

function sync(isOpen: boolean) {
  if (isOpen && !dialog.value?.open) dialog.value?.showModal?.()
  else if (!isOpen && dialog.value?.open) dialog.value.close()
}
watch(open, sync)
onMounted(() => sync(open.value))
</script>

<template>
  <!-- @close.self: a dialog opened inside this one must not close it too. -->
  <dialog ref="dialog" class="tavern-dialog" :class="size" :aria-labelledby="id" @close.self="open = false">
    <button type="button" class="close-diamond" aria-label="Close" @click="open = false">
      <span aria-hidden="true">✕</span>
    </button>
    <div class="frame">
      <h2 :id="id" class="title font-tavern">{{ title }}</h2>
      <div class="content">
        <!-- v-if: a closed dialog starts fresh the next time it opens. -->
        <slot v-if="open" />
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.tavern-dialog {
  position: fixed;
  margin: auto;
  max-width: calc(100vw - 2.5rem);
  max-height: calc(100dvh - 3.5rem);
  overflow: visible; /* the close diamond hangs over the corner */
  background: transparent;
  color: var(--color-parchment);
  --tome-label: initial; /* opened from parchment (LootsPanel), it's still a dark sheet */
}
.sm { width: 26rem; }
.md { width: 38rem; }
.lg { width: 60rem; }
/* The whole screen, for a page of its own on phones. */
.full { width: 100vw; max-width: none; height: 100dvh; max-height: none; }
.full .frame { height: 100%; }
.full .content { flex: 1; }
.full .close-diamond { top: 12px; right: 12px; }
@media (max-width: 767.98px) {
  .tavern-dialog:not(.full) .close-diamond { right: -4px; } /* stays inside the screen */
}

.tavern-dialog::backdrop {
  background: #0d0906d9;
}
.tavern-dialog[open] {
  animation: open-tome 0.22s ease-out;
}
@keyframes slide-up {
  from { opacity: 0.4; transform: translateY(40%); }
}
@keyframes fade-in {
  from { opacity: 0; }
}
@keyframes open-tome {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
}

.frame {
  display: flex;
  flex-direction: column;
  max-height: inherit;
  border: 22px solid transparent;
  border-image: url('../../assets/app/modal-frame.svg') 24 / 22px stretch;
  background: radial-gradient(at 50% 0, #4a3020, transparent 65%), var(--color-dark-brown);
  background-origin: border-box;
  box-shadow: 0 0 0 1px #000, 0 20px 60px #000c, 0 0 45px #ca901122;
}

.title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  padding: 0.25rem 1.5rem 1rem;
  color: var(--color-shine);
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1.2;
  text-align: center;
  text-transform: uppercase;
}
/* ——◇ TITLE ◇—— */
.title::before,
.title::after {
  content: '';
  flex: none;
  width: 44px;
  height: 11px;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='11'%3E%3Cpath d='M0 5.5h32M32.5 5.5l5-5 5 5-5 5z' fill='none' stroke='%23CA9011' stroke-width='1.2'/%3E%3C/svg%3E") no-repeat;
}
.title::after {
  transform: scaleX(-1);
}

.content {
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem 0.6rem 0.4rem;
}

.close-diamond {
  position: absolute;
  top: -10px;
  right: -10px;
  z-index: 2;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 2px solid var(--color-dark-brown);
  outline: 1.5px solid var(--color-gold);
  background: linear-gradient(135deg, var(--color-shine), var(--color-gold));
  color: var(--color-dark-brown);
  font-weight: 800;
  line-height: 1;
  cursor: pointer;
  transform: rotate(45deg);
  transition: box-shadow 0.2s;
}
.close-diamond span {
  transform: rotate(-45deg);
}
.close-diamond:hover,
.close-diamond:focus-visible {
  box-shadow: 0 0 6px var(--color-shine), 0 0 18px var(--color-gold);
}

/* Phones: thinner frame and wider sheet, so there is more room inside. */
@media (max-width: 767.98px) {
  .tavern-dialog:not(.full) { max-width: calc(100vw - 1.75rem); }
  .frame { border-width: 14px; border-image-width: 14px; }
  .title { padding: 0.25rem 1.75rem 0.75rem; font-size: 1.1rem; }
  .title::before, .title::after { width: 24px; background-position: right; }
  .content { padding-inline: 0.15rem; }
  /* Comes up from the bottom of the screen. */
  .tavern-dialog[open] { animation: slide-up 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .tavern-dialog::backdrop { animation: fade-in 0.2s; }
}

@media (prefers-reduced-motion: reduce) {
  .tavern-dialog[open], .tavern-dialog::backdrop { animation: none; }
}
</style>
