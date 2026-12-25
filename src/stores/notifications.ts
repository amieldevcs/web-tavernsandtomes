import { ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/api/notifications'
import type { AppNotification } from '@/types/notification'

const POLL_MS = 60_000

export const useNotificationStore = defineStore('notifications', () => {
  const items = ref<AppNotification[]>([])
  const unreadCount = ref(0)
  const loaded = ref(false)
  const failed = ref(false)

  // Same "request number" trick as the campaign store. Marking something as read (or logging
  // out) raises it too, so an answer that was already on its way can't undo the change.
  let request = 0
  let timer: ReturnType<typeof setInterval> | null = null

  async function load(): Promise<void> {
    const requestId = ++request
    try {
      const list = await fetchNotifications()
      if (requestId !== request) return
      items.value = list.data
      unreadCount.value = list.unread_count
      loaded.value = true
      failed.value = false
    } catch {
      if (requestId === request) failed.value = true
    }
  }

  async function markRead(notification: AppNotification): Promise<void> {
    if (notification.read_at) return
    request++
    // Update the badge right away; if the request fails, the next poll puts it back.
    items.value = items.value.map((n) =>
      n.id === notification.id ? { ...n, read_at: new Date().toISOString() } : n,
    )
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    try {
      await markNotificationRead(notification.id)
    } catch {
      await load()
    }
  }

  async function markAllRead(): Promise<void> {
    if (unreadCount.value === 0) return
    request++
    const now = new Date().toISOString()
    items.value = items.value.map((n) => ({ ...n, read_at: n.read_at ?? now }))
    unreadCount.value = 0
    try {
      await markAllNotificationsRead()
    } catch {
      await load()
    }
  }

  // Ask again every minute, but not from a tab nobody is looking at.
  function startPolling(): void {
    stopPolling()
    void load()
    timer = setInterval(() => {
      if (!document.hidden) void load()
    }, POLL_MS)
  }

  function stopPolling(): void {
    if (timer) clearInterval(timer)
    timer = null
  }

  // On logout, so the next person never sees our notifications.
  function reset(): void {
    request++
    items.value = []
    unreadCount.value = 0
    loaded.value = false
    failed.value = false
  }

  return { items, unreadCount, loaded, failed, load, markRead, markAllRead, startPolling, stopPolling, reset }
})
