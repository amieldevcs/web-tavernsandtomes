export interface Campaign {
    campagin_id: string
    name: string
    description: string | null
}

export interface CampaignPayload {
    name: string
    description: string
}