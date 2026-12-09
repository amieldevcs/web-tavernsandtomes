// Matches one item returned by CampaignResource on the Laravel Site
export interface Campaign {
    campaign_id: string
    campaign_name: string
    description: string | null
    ruleset: string
    created_by: number
    is_creator: boolean
    assigned_dungeon_master: number | null
    campaign_start_date: string | null
    campaign_end_date: string | null
    is_started: boolean
    is_admin: boolean
    is_dm: boolean
    is_current: boolean
    member_count?: number
}

// One person in a campaign (GET /campaigns/{id}/members)
export interface CampaignMember {
    id: number
    name: string
    role: string // 'player' | 'dm' | 'co_dm'
    is_admin: boolean
    is_story_writer: boolean
}

// What POST /campaigns accepts. created_by is set by the server
export interface CampaignPayload {
    campaign_name: string
    description?: string | null
    ruleset?: string
}

// What POST /campaigns/{id}/start accepts
export interface StartCampaignPayload {
    assigned_dungeon_master: number
    campaign_start_date?: string
}