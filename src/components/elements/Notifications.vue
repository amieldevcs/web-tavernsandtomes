<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { formatTimeAgo } from '@vueuse/core'
import RpgIcon from '../common/RpgIcon.vue'
import { useCampaignStore } from '@/stores/campaign'
import { useNotificationStore } from '@/stores/notifications'
import { useToastStore } from '@/stores/toast'
import type { AppNotification } from '@/types/notification'

const store = useNotificationStore()
const campaign = useCampaignStore()
const toast = useToastStore()
const router = useRouter()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

const badge = computed(() => (store.unreadCount > 9 ? '9+' : String(store.unreadCount)))
const buttonLabel = computed(() =>
    store.unreadCount ? `Notifications, ${store.unreadCount} unread` : 'Notifications',
)

function toggle() {
    open.value = !open.value
    if (open.value) void store.load()
}

// Reading one also takes you to what it is about.
async function choose(notification: AppNotification) {
    open.value = false
    void store.markRead(notification)

    if (notification.type === 'CampaignInvitationNotification') {
        await router.push({ name: 'invitation', params: { token: notification.data.token } })
        return
    }

    if (notification.type === 'CampaignInvitationAcceptedNotification') {
        try {
            // The campaign page shows the CURRENT campaign, so switch to the right one first.
            await campaign.setCurrent(notification.data.campaign_id)
            await campaign.loadMembers(true) // the cached party doesn't have the new player yet
            await router.push({ name: 'campaign' })
        } catch (error) {
            toast.apiError('Could not open the campaign', error)
        }
    }
}

// Close when clicking anywhere outside, or pressing Escape (same as CampaignSwitcher).
function onDocumentClick(event: MouseEvent) {
    if (root.value && !root.value.contains(event.target as Node)) open.value = false
}
function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') open.value = false
}

onMounted(() => {
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onKeydown)
    store.startPolling()
})
onBeforeUnmount(() => {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onKeydown)
    store.stopPolling()
})
</script>

<template>
    <div ref="root" class="relative">
        <button
            type="button"
            id="app-notifications"
            class="relative cursor-pointer rounded-full border border-timber p-1 transition hover:border-gold"
            :aria-label="buttonLabel"
            :aria-expanded="open"
            aria-controls="notification-list"
            @click="toggle"
        >
            <span class="block rounded-full bg-timber px-2 py-1">
                <RpgIcon name="raven" class="text-[20px]" />
            </span>
            <span
                v-if="store.unreadCount"
                aria-hidden="true"
                class="absolute -top-1 -right-1 min-w-5 rounded-full bg-red px-1 text-center text-xs leading-5 font-bold text-ink"
            >
                {{ badge }}
            </span>
        </button>

        <!-- Phones: across the screen, because the header wraps and the bell can end up on the left. -->
        <div
            v-if="open"
            id="notification-list"
            class="fixed inset-x-4 z-30 mt-3 rounded-lg sm:absolute sm:inset-x-auto sm:right-0 sm:w-80 border border-timber bg-cream text-leather shadow-lg"
        >
            <div class="flex items-center justify-between gap-2 border-b border-timber/40 px-4 py-2">
                <h2 class="font-tavern font-bold">Notifications</h2>
                <button
                    v-if="store.unreadCount"
                    type="button"
                    class="cursor-pointer text-xs underline"
                    @click="store.markAllRead()"
                >
                    Mark all as read
                </button>
            </div>

            <p v-if="store.failed && !store.loaded" class="px-4 py-3 text-sm" role="alert">
                Could not load your notifications.
                <button type="button" class="cursor-pointer underline" @click="store.load()">Retry</button>
            </p>
            <p v-else-if="!store.loaded" class="px-4 py-3 text-sm">Loading notifications…</p>
            <p v-else-if="store.items.length === 0" class="px-4 py-6 text-center text-sm text-almond">
                No ravens have arrived yet.
            </p>

            <ul v-else class="max-h-80 overflow-y-auto py-1">
                <li v-for="notification in store.items" :key="notification.id">
                    <button
                        type="button"
                        class="flex w-full cursor-pointer items-start gap-2 px-4 py-2 text-left text-sm hover:bg-timber/20"
                        @click="choose(notification)"
                    >
                        <span
                            class="mt-1.5 size-2 shrink-0 rounded-full"
                            :class="notification.read_at ? 'bg-transparent' : 'bg-red'"
                            aria-hidden="true"
                        />
                        <span class="min-w-0 flex-1 break-words">
                            <span v-if="!notification.read_at" class="sr-only">Unread: </span>
                            <template v-if="notification.type === 'CampaignInvitationNotification'">
                                <strong>{{ notification.data.invited_by ?? 'A guild master' }}</strong>
                                invited you to join <strong>{{ notification.data.campaign_name }}</strong>
                            </template>
                            <template v-else-if="notification.type === 'CampaignInvitationAcceptedNotification'">
                                <strong>{{ notification.data.accepted_by }}</strong>
                                accepted your invitation to <strong>{{ notification.data.campaign_name }}</strong>
                            </template>
                            <span class="block text-xs text-almond">
                                {{ formatTimeAgo(new Date(notification.created_at)) }}
                            </span>
                        </span>
                    </button>
                </li>
            </ul>
        </div>
    </div>
</template>
