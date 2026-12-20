import { ref } from 'vue'
import { defineStore } from 'pinia'
import { parseApiError } from '@/lib/error'

// Response notifications for create / update / delete. Any component can call
//   const toast = useToastStore(); toast.success('Character created')
// and <ToastStack> (mounted once in App.vue) shows it at the bottom right.

export type ToastKind = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: number
  kind: ToastKind
  title: string
  message?: string
}

// How long each kind stays up. Errors stay longer: there's more to read and it matters more.
const DURATION: Record<ToastKind, number> = { success: 3500, info: 4000, warning: 5000, error: 6500 }
// Older toasts beyond this are dropped so the stack never covers the page.
const MAX_TOASTS = 5

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function push(kind: ToastKind, title: string, message?: string): number {
    const id = nextId++
    toasts.value = [...toasts.value, { id, kind, title, message }].slice(-MAX_TOASTS)
    schedule(id, DURATION[kind])
    return id
  }

  function schedule(id: number, ms: number) {
    clearTimeout(timers.get(id))
    timers.set(id, setTimeout(() => dismiss(id), ms))
  }

  function dismiss(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  // Hovering the stack pauses every timer (so a toast doesn't vanish while being read);
  // leaving restarts them with a short grace period.
  function pause() {
    timers.forEach((t) => clearTimeout(t))
  }
  function resume() {
    toasts.value.forEach((t) => schedule(t.id, 2000))
  }

  return {
    toasts,
    push,
    dismiss,
    pause,
    resume,
    success: (title: string, message?: string) => push('success', title, message),
    info: (title: string, message?: string) => push('info', title, message),
    warning: (title: string, message?: string) => push('warning', title, message),
    error: (title: string, message?: string) => push('error', title, message),
    // Shortcut for a failed API call: uses the server's message when there is one.
    apiError: (title: string, err: unknown) => push('error', title, parseApiError(err).message),
  }
})
