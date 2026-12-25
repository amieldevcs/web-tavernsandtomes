import api from '@/api/client'
import type { NotificationList } from '@/types/notification'

export async function fetchNotifications(): Promise<NotificationList> {
  const { data } = await api.get<NotificationList>('/notifications')
  return data
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.post(`/notifications/${id}/read`)
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post('/notifications/read-all')
}
