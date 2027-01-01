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
    // Only sent when the API counted members (withCount), so it can be missing.
    members_count?: number
    // The logged-in user's character in this campaign, or null if they haven't made one yet.
    my_character_id: number | null
    // The same character, with what the sidebar / top bar show (null without a character).
    my_character: MyCharacterSummary | null
    // The party's guild. Both null until an admin or story writer adds one.
    guild_name: string | null
    guild_emblem_url: string | null
}

// What POST /campaigns/{id}/guild accepts (admins and story writers, also after the campaign starts)
export interface GuildPayload {
    guild_name: string // '' takes the name away
    guild_emblem: File | null // null keeps the current emblem
    remove_emblem: boolean
}

export interface MyCharacterSummary {
    id: number
    character_name: string
    profile_picture_url: string | null
}

// One person in a campaign (GET /campaigns/{id}/members)
export interface CampaignMember {
    id: number
    name: string
    role: string // 'player' | 'dm' | 'co_dm'
    is_admin: boolean
    is_story_writer: boolean
    // Has this member made their character in this campaign yet? (badge in the party list)
    has_character: boolean
    // Their character in this campaign (null until they make one). Session pages show it
    // instead of the account name.
    character: PartyCharacter | null
}

export interface PartyCharacter {
    id: number
    character_name: string
    class_name: string | null
    class_slug: string | null // finds the class banner (lib/classBanners.ts)
    race_name: string | null
    level: number
    // Both null when the rules data has no hit die for the class.
    current_hit_points: number | null
    max_hit_points: number | null
    character_image_url: string | null
    profile_picture_url: string | null
}

// What POST /campaigns accepts. created_by is set by the server
export interface CampaignPayload {
    campaign_name: string
    description?: string | null
    ruleset?: string
}

// What PATCH /campaigns/{id} accepts (only before the campaign starts)
export interface UpdateCampaignPayload {
    campaign_name?: string
    description?: string
    ruleset?: string
}

// What POST /campaigns/{id}/start accepts
export interface StartCampaignPayload {
    assigned_dungeon_master: number
    story_writers?: number[] // user ids; who isn't in it loses the flag, left out = nothing changes
    campaign_start_date?: string
}
// One invitation (CampaignInvitationResource on the Laravel side)
export interface CampaignInvitation {
    invitation_id: string
    email: string
    status: 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired'
    invited_by?: string | null
    expires_at: string
    accepted_at?: string | null
    // True when the invited person already made a character in this campaign
    has_character: boolean
    created_at: string
}

// GET /invitations/{token}: what anyone holding the link may see (no login needed)
export interface InvitationPreview {
    campaign_name: string
    invited_by: string | null
    email: string // always lowercase
    status: CampaignInvitation['status']
    expires_at: string
    account_exists: boolean // sign in, or create an account?
}

// Emails the API did not invite, e.g. the person is already a member
export interface SkippedInvitation {
    email: string
    reason: 'already_member' | string
}

// What POST /campaigns/{id}/invitations returns
export interface SendInvitationsResult {
    data: CampaignInvitation[]
    skipped: SkippedInvitation[]
}
