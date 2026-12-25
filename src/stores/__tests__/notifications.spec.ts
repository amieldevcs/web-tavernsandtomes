import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/api/notifications'
import { useNotificationStore } from '../notifications'
import type { AppNotification, NotificationList } from '@/types/notification'

vi.mock('@/api/notifications')

const accepted = (id: string): AppNotification => ({
  id,
  type: 'CampaignInvitationAcceptedNotification',
  data: { invitation_id: 'i', campaign_id: 'c', campaign_name: 'Lord of the Seeds', accepted_by: 'Alma' },
  read_at: null,
  created_at: '2026-12-25T10:00:00+00:00',
})
const list = (): NotificationList => ({ unread_count: 2, data: [accepted('a'), accepted('b')] })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  vi.mocked(fetchNotifications).mockImplementation(async () => list())
})

describe('notification store', () => {
  it('marks one as read once', async () => {
    const store = useNotificationStore()
    await store.load()
    await store.markRead(store.items[0]!)
    await store.markRead(store.items[0]!)
    expect(store.unreadCount).toBe(1)
    expect(markNotificationRead).toHaveBeenCalledTimes(1)
  })

  it('puts the badge back when marking as read fails', async () => {
    const store = useNotificationStore()
    await store.load()
    vi.mocked(markAllNotificationsRead).mockRejectedValue(new Error('offline'))
    await store.markAllRead()
    expect(store.unreadCount).toBe(2)
  })

  it('ignores an answer that arrives after logout', async () => {
    const store = useNotificationStore()
    let answer!: (value: NotificationList) => void
    vi.mocked(fetchNotifications).mockReturnValue(new Promise((resolve) => { answer = resolve }))
    const loading = store.load()
    store.reset()
    answer(list())
    await loading
    expect(store.items).toEqual([])
  })
})
