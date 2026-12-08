import api from '@/api/client'
import type { Campaign, CampaignMember, StartCampaignPayload } from '@/types/campaign'

export async function fetchMembers(campaignId: string): Promise<CampaignMember[]> {
  const { data } = await api.get<{ data: CampaignMember[] }>(`/campaigns/${campaignId}/members`)
  return data.data
}

export async function startCampaign(
  campaignId: string,
  payload: StartCampaignPayload,
): Promise<Campaign> {
  const { data } = await api.post<{ data: Campaign }>(`/campaigns/${campaignId}/start`, payload)
  return data.data
}