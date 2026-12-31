<script setup lang="ts">
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import { useConfirmStore } from '@/stores/confirm'
import { formatDate } from '@/lib/format'
import type { CampaignInvitation } from '@/types/campaign'

// Read-only list of a campaign's invitations. The API already sorts it:
// accepted first, then pending, then declined/expired.
// With `cancellable`, pending rows get an [x] that emits "cancel"; the parent does the request.
const props = withDefaults(defineProps<{
    invitations: CampaignInvitation[]
    loading?: boolean
    error?: string
    cancellable?: boolean
    // Invitation ids being cancelled right now (their [x] is disabled)
    busy?: Set<string>
}>(), {
    loading: false,
    error: '',
    cancellable: false,
})

const emit = defineEmits<{ (e: 'cancel', invitation: CampaignInvitation): void }>()

const statusLabel: Record<CampaignInvitation['status'], string> = {
    accepted: 'Joined',
    pending: 'Invited',
    declined: 'Declined',
    expired: 'Expired',
    revoked: 'Cancelled',
}

const statusClass: Record<CampaignInvitation['status'], string> = {
    accepted: 'bg-jade/15 text-jade',
    pending: 'bg-gold/15 text-gold',
    declined: 'bg-red/15 text-red',
    expired: 'bg-stone/15 text-stone',
    revoked: 'bg-stone/15 text-stone',
}

const confirm = useConfirmStore()
async function confirmCancel(invitation: CampaignInvitation) {
    if (await confirm.ask({
        title: 'Cancel invitation', confirmLabel: 'Cancel invitation', message: `Cancel the invitation to ${invitation.email}?`,
    })) emit('cancel', invitation)
}
</script>

<template>
    <div>
        <p v-if="props.loading && props.invitations.length === 0" class="text-sm text-stone">Loading invitations…</p>

        <p v-else-if="props.error" class="text-sm text-red" role="alert">{{ props.error }}</p>

        <div
            v-else-if="props.invitations.length === 0"
            class="rounded-lg border border-dashed border-stone p-5 text-center text-sm text-stone"
        >
            No one has been invited yet.
        </div>

        <ul v-else class="flex flex-col gap-2">
            <li
                v-for="invitation in props.invitations"
                :key="invitation.invitation_id"
                class="flex items-center justify-between gap-3 rounded-lg border border-timber px-3 py-2.5"
            >
                <div class="min-w-0">
                    <p class="truncate text-sm text-ink">{{ invitation.email }}</p>
                    <p class="text-xs text-stone">
                        <template v-if="invitation.status === 'accepted'">
                            Joined {{ formatDate(invitation.accepted_at) }}
                        </template>
                        <template v-else-if="invitation.status === 'pending'">
                            Expires {{ formatDate(invitation.expires_at) }}
                        </template>
                        <template v-else>
                            Invited {{ formatDate(invitation.created_at) }}
                        </template>
                    </p>
                </div>

                <div class="flex shrink-0 items-center gap-2">
                    <!-- Character status only means something once they've joined -->
                    <span
                        v-if="invitation.status === 'accepted'"
                        class="rounded-full px-2 py-0.5 text-xs"
                        :class="invitation.has_character ? 'bg-moss/15 text-moss' : 'bg-stone/15 text-stone'"
                    >
                        {{ invitation.has_character ? 'Character ready' : 'No character yet' }}
                    </span>

                    <span class="rounded-full px-2 py-0.5 text-xs" :class="statusClass[invitation.status]">
                        {{ statusLabel[invitation.status] }}
                    </span>

                    <button
                        v-if="props.cancellable && invitation.status === 'pending'"
                        type="button"
                        :disabled="props.busy?.has(invitation.invitation_id)"
                        :aria-label="`Cancel invitation to ${invitation.email}`"
                        title="Cancel invitation"
                        class="flex h-7 w-7 items-center justify-center rounded-md text-xl text-red transition hover:bg-red/15 disabled:opacity-40"
                        @click="confirmCancel(invitation)"
                    >
                        <LoadingSpinner v-if="props.busy?.has(invitation.invitation_id)" class="text-sm" />
                        <template v-else>×</template>
                    </button>
                </div>
            </li>
        </ul>
    </div>
</template>
