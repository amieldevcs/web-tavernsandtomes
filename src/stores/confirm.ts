import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface ConfirmQuestion {
  title: string
  message: string
  confirmLabel: string // what happens on yes: "Delete", "Finish session"
}

// "Are you sure?" in our own dialog instead of the browser's. ConfirmDialog.vue (in App.vue)
// draws it; anything can ask:
//   if (!(await useConfirmStore().ask({ ... }))) return
export const useConfirmStore = defineStore('confirm', () => {
  const question = ref<ConfirmQuestion | null>(null)
  let resolve: ((yes: boolean) => void) | null = null

  function ask(next: ConfirmQuestion): Promise<boolean> {
    answer(false) // a question still open counts as "no", so nobody waits forever
    question.value = next
    return new Promise((done) => { resolve = done })
  }

  function answer(yes: boolean) {
    question.value = null
    resolve?.(yes)
    resolve = null
  }

  return { question, ask, answer }
})
