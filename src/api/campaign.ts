import api from '@/api/client'
import type {
  Campaign,
  CampaignMember,
  CampaignInvitation,
  CampaignPayload,
  GuildPayload,
  SendInvitationsResult,
  StartCampaignPayload,
  UpdateCampaignPayload,
} from '@/types/campaign'

export async function fetchMembers(campaignId: string): Promise<CampaignMember[]> {
  const { data } = await api.get<{ data: CampaignMember[] }>(`/campaigns/${campaignId}/members`)
  return data.data
}

// Create Campaign POST request
export async function createCampaign(payload: CampaignPayload): Promise<Campaign> {
  const { data } = await api.post<{ data: Campaign }>('/campaigns', payload);
  return data.data
}

// PUT | UPDATE Start campaign API
export async function startCampaign(
  campaignId: string,
  payload: StartCampaignPayload,
): Promise<Campaign> {
  const { data } = await api.post<{ data: Campaign }>(`/campaigns/${campaignId}/start`, payload)
  return data.data
}

// Invite people by email. The API emails each address a link to /invitations/:token,
// and skips anyone who is already a member (returned in `skipped`).
export async function sendInvitations(
  campaignId: string,
  emails: string[],
): Promise<SendInvitationsResult> {
  const { data } = await api.post<SendInvitationsResult>(`/campaigns/${campaignId}/invitations`, {
    emails,
  })
  return data
}

// Edit name/description/ruleset. The API answers 403 once the campaign has started.
export async function updateCampaign(
  campaignId: string,
  payload: UpdateCampaignPayload,
): Promise<Campaign> {
  const { data } = await api.patch<{ data: Campaign }>(`/campaigns/${campaignId}`, payload)
  return data.data
}

// Admin only. Accepted first, then pending, then declined/expired. Cancelled ones are left out.
export async function fetchInvitations(campaignId: string): Promise<CampaignInvitation[]> {
  const { data } = await api.get<{ data: CampaignInvitation[] }>(
    `/campaigns/${campaignId}/invitations`,
  )
  return data.data
}

// Cancel a pending invitation (the link in the email stops working)
export async function cancelInvitation(campaignId: string, invitationId: string): Promise<void> {
  await api.delete(`/campaigns/${campaignId}/invitations/${invitationId}`)
}

// Guild name + emblem. Sent as form-data because of the file (the browser sets the header).
export async function updateGuild(campaignId: string, payload: GuildPayload): Promise<Campaign> {
  const body = new FormData()
  body.append('guild_name', payload.guild_name)
  if (payload.guild_emblem) body.append('guild_emblem', payload.guild_emblem)
  if (payload.remove_emblem) body.append('remove_emblem', '1')
  const { data } = await api.post<{ data: Campaign }>(`/campaigns/${campaignId}/guild`, body)
  return data.data
}
