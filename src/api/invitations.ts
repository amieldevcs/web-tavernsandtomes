import api from '@/api/client'
import type { Campaign, InvitationPreview } from '@/types/campaign'

// The invitee's side. (Sending and cancelling invitations is in api/campaign.ts.)
const path = (token: string) => `/invitations/${encodeURIComponent(token)}`

// Public: works without being logged in.
export async function fetchInvitation(token: string): Promise<InvitationPreview> {
  const { data } = await api.get<{ data: InvitationPreview }>(path(token))
  return data.data
}

// Returns the campaign that was joined.
export async function acceptInvitation(token: string): Promise<Campaign> {
  const { data } = await api.post<{ data: Campaign }>(`${path(token)}/accept`)
  return data.data
}

export async function declineInvitation(token: string): Promise<void> {
  await api.post(`${path(token)}/decline`)
}
