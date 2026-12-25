<script setup lang="ts">
import { computed } from 'vue'
import { faCheck } from '@fortawesome/free-solid-svg-icons'
import ArcaneButton from './ArcaneButton.vue'
import TavernDialog from './TavernDialog.vue'
import { useConfirmStore } from '@/stores/confirm'

// The one "are you sure?" dialog of the app, see stores/confirm.ts. Closing it means no.
const confirm = useConfirmStore()
const open = computed({
  get: () => !!confirm.question,
  set: (isOpen) => { if (!isOpen) confirm.answer(false) },
})
</script>

<template>
  <TavernDialog v-model:open="open" :title="confirm.question?.title ?? ''" size="sm">
    <p class="py-2 text-center leading-relaxed wrap-anywhere">{{ confirm.question?.message }}</p>
    <div class="mt-4 flex flex-wrap justify-center gap-3">
      <!-- The dialog opens with the focus on its close button, so Enter by accident deletes nothing. -->
      <ArcaneButton label="Go back" size="sm" icon="cancel" intent="secondary" @click="confirm.answer(false)" />
      <ArcaneButton :label="confirm.question?.confirmLabel" size="sm" :icon="faCheck" icon-type="fontawesome" intent="danger" @click="confirm.answer(true)" />
    </div>
  </TavernDialog>
</template>
