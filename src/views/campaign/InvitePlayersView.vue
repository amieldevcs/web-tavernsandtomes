<script setup lang="ts">
import { computed, ref } from 'vue'
import Panel from '@/components/elements/Panel.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import InviteMembers from '@/components/campaign/InviteMembers.vue'
import InvitationList from '@/components/campaign/InvitationList.vue'
import { useCampaignStore } from '@/stores/campaign'
import { useCampaignInvitations } from '@/composables/useCampaignInvitations'
import IconSend from '~icons/material-symbols/Send'
import { useToastStore } from '@/stores/toast'

const campaign = useCampaignStore()
const current = computed(() => campaign.current)
const campaignId = computed(() => current.value?.campaign_id)

// Each piece is a ref (or function), destructured so the template can use them directly.
const {
    invitations, accepted, pending, loading: invitesLoading, loadError, actionError, sending, skipped, cancelling, cancel, send: sendInvites,
} = useCampaignInvitations(campaignId)

// Same email picker as the New Campaign form; it exposes `emails` and `clear()`.
const picker = ref<InstanceType<typeof InviteMembers> | null>(null)
const sentCount = ref(0)
const toast = useToastStore()

async function send() {
    const emails = [...(picker.value?.emails ?? [])]
    sentCount.value = 0
    if (await sendInvites(emails)) {
        sentCount.value = emails.length - skipped.value.length
        picker.value?.clear()
        toast.success('Invitations sent', `${sentCount.value} invitation${sentCount.value === 1 ? '' : 's'} on the way.`)
    } else if (actionError.value) {
        toast.error('Could not send the invitations', actionError.value)
    }
}

const skipReason: Record<string, string> = { already_member: 'already in the campaign' }
</script>

<template>
<div class="mb-5 max-w-[800px] w-full mx-auto flex flex-col gap-5">
    <Panel v-if="!current">
        <p class="text-sm text-stone">You don't have a campaign yet.</p>
    </Panel>

    <Panel v-else-if="!current.is_admin">
        <p class="text-sm text-stone">Only a campaign admin can invite players.</p>
    </Panel>

    <template v-else>
        <Panel>
            <InviteMembers ref="picker" class="mb-4" />

            <p v-if="actionError" class="mb-3 text-sm text-red" role="alert">{{ actionError }}</p>
            <p v-if="sentCount > 0" class="mb-3 text-sm text-jade" role="status">
                {{ sentCount }} invitation{{ sentCount === 1 ? '' : 's' }} sent.
            </p>
            <ul v-if="skipped.length" class="mb-3 text-xs text-stone">
                <li v-for="s in skipped" :key="s.email">
                    Skipped {{ s.email }}: {{ skipReason[s.reason] ?? s.reason }}
                </li>
            </ul>

            <div class="flex">
                <GlyphButton
                    class="ms-auto"
                    :loading="sending" :label="sending ? 'Sending…' : 'Send Invitations'"
                    intent="secondary" tone="cyan"
                    iconType="material"
                    :icon="IconSend"
                    :disabled="sending || (picker?.emails.length ?? 0) === 0"
                    @click="send"
                />
            </div>
        </Panel>

        <Panel>
            <h3 class="font-tavern text-lg font-bold text-almond mb-1">Players</h3>
            <p class="mb-3 text-xs text-stone">
                {{ accepted.length }} joined · {{ pending.length }} waiting for an answer
            </p>
            <InvitationList
                :invitations="invitations"
                :loading="invitesLoading"
                :error="loadError"
                :busy="cancelling"
                cancellable
                @cancel="cancel"
            />
        </Panel>
    </template>
</div>
</template>
