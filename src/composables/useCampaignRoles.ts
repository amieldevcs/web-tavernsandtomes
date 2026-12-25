import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import type { PanelRole } from '@/types/panelTitle'

// Turns the current campaign flags into a list of roles, so UI config can say
// `roles: ['admin', 'dm']` instead of repeating `campaign.current?.is_admin || ...`.
// This only HIDES controls; the API policies are still the real gatekeeper (403).
export function useCampaignRoles() {
    const campaign = useCampaignStore()
    const auth = useAuthStore()

    const roles = computed<Set<PanelRole>>(() => {
        const c = campaign.current
        if (!c) return new Set<PanelRole>(['guest'])

        const set = new Set<PanelRole>(['member'])
        if (c.is_admin) set.add('admin')
        if (c.is_dm) set.add('dm')
        if (c.is_creator) set.add('creator')
        // is_story_writer isn't on the campaign; it comes from the cached members list.
        const me = campaign.members.find((m) => m.id === auth.user?.id)
        // An admin sees everything a story writer does.
        if (me?.is_story_writer || set.has('admin')) set.add('story_writer')
        return set
    })

    // No list (or empty list) = visible to everyone.
    function canSee(allowed?: PanelRole[]): boolean {
        if (!allowed || allowed.length === 0) return true
        return allowed.some((r) => roles.value.has(r))
    }

    return { roles, canSee }
}
