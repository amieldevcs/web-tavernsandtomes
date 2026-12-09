import api from '@/api/client'
import type { Campaign, CampaignMember, CampaignPayload, StartCampaignPayload } from '@/types/campaign'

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