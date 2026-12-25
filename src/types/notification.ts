// What each kind of notification carries in `data` (toArray() of the Laravel notification).
export interface InvitationNotificationData {
  invitation_id: string
  token: string
  campaign_name: string
  invited_by: string | null
  expires_at: string
}

export interface InvitationAcceptedNotificationData {
  invitation_id: string
  campaign_id: string
  campaign_name: string
  accepted_by: string
}

interface NotificationBase {
  id: string
  read_at: string | null
  created_at: string
}

// `type` is the Laravel class name. Checking it tells TypeScript which `data` we have.
export type AppNotification =
  | (NotificationBase & { type: 'CampaignInvitationNotification'; data: InvitationNotificationData })
  | (NotificationBase & {
      type: 'CampaignInvitationAcceptedNotification'
      data: InvitationAcceptedNotificationData
    })

// GET /notifications: the latest 20, plus the count of ALL unread ones for the badge
export interface NotificationList {
  unread_count: number
  data: AppNotification[]
}
