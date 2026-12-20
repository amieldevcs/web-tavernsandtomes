import { computed, ref, watch, type Ref } from 'vue'
import { cancelInvitation, fetchInvitations, sendInvitations } from '@/api/campaign'
import { parseApiError } from '@/lib/error'
import type { CampaignInvitation, SkippedInvitation } from '@/types/campaign'
import { useToastStore } from '@/stores/toast'

// Invitation list of one campaign, shared by the Edit Campaign and Invite Players pages.
// Pass a ref to the campaign id: when it changes (campaign switcher), the list reloads.
export function useCampaignInvitations(campaignId: Ref<string | undefined>) {
  const invitations = ref<CampaignInvitation[]>([])
  const loading = ref(false)
  const loadError = ref('')
  const actionError = ref('')
  const sending = ref(false)
  const skipped = ref<SkippedInvitation[]>([])
  // Ids being cancelled right now, so only that row shows a spinner
  const cancelling = ref<Set<string>>(new Set())
  // Same "request number" trick as the campaign store: answers for an old campaign are dropped.
  let request = 0

  const accepted = computed(() => invitations.value.filter((i) => i.status === 'accepted'))
  const pending = computed(() => invitations.value.filter((i) => i.status === 'pending'))

  async function load(): Promise<void> {
    const id = campaignId.value
    if (!id) return
    const requestId = ++request
    loading.value = true
    loadError.value = ''
    try {
      const list = await fetchInvitations(id)
      if (requestId === request) invitations.value = list
    } catch (error) {
      if (requestId === request) loadError.value = parseApiError(error).message
    } finally {
      if (requestId === request) loading.value = false
    }
  }

  async function cancel(invitation: CampaignInvitation): Promise<void> {
    const id = campaignId.value
    if (!id || cancelling.value.has(invitation.invitation_id)) return
    actionError.value = ''
    cancelling.value.add(invitation.invitation_id)
    try {
      await cancelInvitation(id, invitation.invitation_id)
      // Cancelled invitations are not listed by the API, so just drop the row.
      invitations.value = invitations.value.filter(
        (i) => i.invitation_id !== invitation.invitation_id,
      )
      useToastStore().success('Invitation cancelled', invitation.email)
    } catch (error) {
      actionError.value = parseApiError(error).message
      useToastStore().error('Could not cancel the invitation', actionError.value)
    } finally {
      cancelling.value.delete(invitation.invitation_id)
    }
  }

  // Returns true when the request went through, so the caller can clear its email list.
  async function send(emails: string[]): Promise<boolean> {
    const id = campaignId.value
    if (!id || emails.length === 0 || sending.value) return false
    sending.value = true
    actionError.value = ''
    skipped.value = []
    try {
      const result = await sendInvitations(id, emails)
      skipped.value = result.skipped
      await load() // re-read so the order (accepted first) stays the server's
      return true
    } catch (error) {
      const parsed = parseApiError(error)
      // Laravel names per-email errors "emails.0", "emails.1"... show the first one.
      actionError.value = Object.values(parsed.fields)[0]?.[0] ?? parsed.message
      return false
    } finally {
      sending.value = false
    }
  }

  watch(campaignId, () => {
    invitations.value = []
    void load()
  }, { immediate: true })

  return {
    invitations, accepted, pending, loading, loadError, actionError,
    sending, skipped, cancelling, load, cancel, send,
  }
}
