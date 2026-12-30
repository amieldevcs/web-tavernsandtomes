<script setup lang="ts">
// Where the link in the invitation email (and the bell) lands: /invitations/:token.
// One page for everyone, because the person opening the link may
//   - have no account            -> create one here, which also joins the campaign
//   - have an account            -> sign in here, then accept or decline
//   - be signed in already       -> accept or decline
//   - be signed in as someone else, or not have verified their email yet -> told what to do
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { isAxiosError } from 'axios'
import AuthCard from '@/components/auth/AuthCard.vue'
import TextField from '@/components/auth/TextField.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconCheck from '~icons/material-symbols/Check'
import IconLogin from '~icons/material-symbols/Login'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'
import { acceptInvitation, declineInvitation, fetchInvitation } from '@/api/invitations'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { formatDate } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import { useToastStore } from '@/stores/toast'
import type { InvitationPreview } from '@/types/campaign'

const props = defineProps<{ token: string }>()

const auth = useAuthStore()
const campaign = useCampaignStore()
const toast = useToastStore()
const router = useRouter()

const invitation = ref<InvitationPreview | null>(null)
const loadError = ref<'not-found' | 'failed' | null>(null)

const form = reactive({ name: '', password: '', password_confirmation: '' })
const busy = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})
const linkSent = ref(false)

type Step = 'loading' | 'not-found' | 'failed' | 'closed' | 'sign-in' | 'register' | 'wrong-account' | 'verify' | 'answer'

// Which of the cards below to show. Computed, so signing in or out moves the page on by itself.
const step = computed<Step>(() => {
    if (loadError.value) return loadError.value
    if (!invitation.value) return 'loading'
    if (invitation.value.status !== 'pending') return 'closed'
    if (!auth.user) return invitation.value.account_exists ? 'sign-in' : 'register'
    if (auth.user.email.toLowerCase() !== invitation.value.email) return 'wrong-account'
    return auth.isVerified ? 'answer' : 'verify'
})

const CLOSED_TEXT: Record<Exclude<InvitationPreview['status'], 'pending'>, string> = {
    accepted: 'This invitation has already been accepted.',
    declined: 'This invitation was declined.',
    revoked: 'This invitation was cancelled by the campaign admin.',
    expired: 'This invitation has expired. Ask for a new one to join the party.',
}
const closedText = computed(() => {
    const status = invitation.value?.status
    return status && status !== 'pending' ? CLOSED_TEXT[status] : ''
})

const TITLES: Partial<Record<Step, string>> = {
    'not-found': 'Lost Invitation',
    failed: 'Lost Invitation',
    closed: 'Invitation Closed',
}
const title = computed(() => TITLES[step.value] ?? "You're Invited")

async function load() {
    const token = props.token
    loadError.value = null
    try {
        const result = await fetchInvitation(token)
        if (token === props.token) invitation.value = result
    } catch (error) {
        if (token !== props.token) return
        loadError.value = isAxiosError(error) && error.response?.status === 404 ? 'not-found' : 'failed'
    }
}

// Runs one action at a time, and puts whatever goes wrong on the page.
async function run(action: () => Promise<void>) {
    if (busy.value) return
    busy.value = true
    message.value = ''
    errors.value = {}
    try {
        await action()
    } catch (error) {
        const parsed = parseApiError(error)
        errors.value = parsed.fields
        // The email isn't a field here, so its errors ("credentials do not match") go on top.
        message.value = parsed.fields.email?.[0] ?? (Object.keys(parsed.fields).length ? '' : parsed.message)
        // 410 = answered, cancelled or expired while this page was open: show that instead.
        if (isAxiosError(error) && error.response?.status === 410) await load()
    } finally {
        busy.value = false
    }
}

async function join() {
    const joined = await acceptInvitation(props.token)

    // Joined from here on, so a hiccup below must not look like a failed accept.
    try {
        await campaign.refresh()
        await campaign.setCurrent(joined.campaign_id)
    } catch {
        // They can still pick it in the campaign switcher.
    }
    toast.success('Welcome to the party!', `You joined ${joined.campaign_name}`)
    await router.replace({ name: 'campaign' })
}

const accept = () => run(join)

const decline = () => run(async () => {
    await declineInvitation(props.token)
    if (invitation.value) invitation.value = { ...invitation.value, status: 'declined' }
})

const signIn = () => run(async () => {
    await auth.login({ email: invitation.value!.email, password: form.password })
    form.password = ''
})

const register = () => run(async () => {
    // The token proves they own this mailbox, so the API skips the verification email.
    await auth.register({ ...form, email: invitation.value!.email, invitation_token: props.token })
    Object.assign(form, { name: '', password: '', password_confirmation: '' })
    // If only this part fails they are signed in, and the page shows Accept with the error.
    if (step.value === 'answer') await join()
})

const switchAccount = () => run(() => auth.logout())

const resendVerification = () => run(async () => {
    await auth.resendVerification()
    linkSent.value = true
})

// The verification email opens in another tab. Coming back to this one re-checks it.
function onFocus() {
    if (step.value === 'verify') void auth.fetchUser()
}
onMounted(() => window.addEventListener('focus', onFocus))
onBeforeUnmount(() => window.removeEventListener('focus', onFocus))

// Also runs when another invitation is opened while this page is already showing.
watch(() => props.token, () => {
    invitation.value = null
    message.value = ''
    errors.value = {}
    linkSent.value = false
    void load()
}, { immediate: true })
</script>

<template>
    <div class="flex min-h-screen w-full items-center justify-center p-7" id="invitation-view">
        <AuthCard :title="title" grow>
            <p v-if="step === 'loading'" role="status">Unrolling the scroll…</p>

            <p v-else-if="step === 'not-found'">
                We can't find this invitation. Check that you opened the whole link from your email.
            </p>

            <template v-else-if="step === 'failed'">
                <p class="mb-5" role="alert">We could not load your invitation.</p>
                <button type="button" class="cursor-pointer underline" @click="load">Try again</button>
            </template>

            <p v-else-if="step === 'closed'">{{ closedText }}</p>

            <template v-else-if="invitation">
                <div class="mb-6">
                    <p class="text-sm">{{ invitation.invited_by ?? 'A guild master' }} invites you to join</p>
                    <p class="my-1 line-clamp-2 font-tavern text-2xl break-words text-gold">{{ invitation.campaign_name }}</p>
                    <p class="text-xs break-words text-stone">
                        For {{ invitation.email }} · Expires {{ formatDate(invitation.expires_at) }}
                    </p>
                </div>

                <p v-if="message" class="mb-4 text-sm text-red" role="alert">{{ message }}</p>

                <!-- Has an account -->
                <form v-if="step === 'sign-in'" @submit.prevent="signIn">
                    <p class="mb-7 text-sm">Sign in to answer this invitation.</p>
                    <!-- Hidden: tells password managers which account this is. -->
                    <input type="email" autocomplete="username" :value="invitation.email" class="hidden" readonly />
                    <TextField id="invite-password" label="Password" type="password" autocomplete="current-password"
                        v-model="form.password" :errors="errors.password?.[0]" required />
                    <GlyphButton type="submit" class="w-full" :disabled="busy"
                        :loading="busy" :label="busy ? 'Signing in…' : 'Sign in'"
                        intent="success" tone="blue" iconType="material" :icon="IconLogin" />
                </form>

                <!-- No account yet -->
                <form v-else-if="step === 'register'" @submit.prevent="register">
                    <p class="mb-7 text-sm">Create your account to join the party.</p>
                    <input type="email" autocomplete="username" :value="invitation.email" class="hidden" readonly />
                    <TextField id="invite-name" label="Name" autocomplete="name"
                        v-model="form.name" :errors="errors.name?.[0]" required />
                    <TextField id="invite-new-password" label="Password (min. 8 characters)" type="password"
                        autocomplete="new-password" v-model="form.password" :errors="errors.password?.[0]" required />
                    <TextField id="invite-confirm-password" label="Confirm password" type="password"
                        autocomplete="new-password" v-model="form.password_confirmation" required />
                    <GlyphButton type="submit" class="w-full" :disabled="busy"
                        :loading="busy" :label="busy ? 'Joining…' : 'Create account & join'"
                        intent="success" tone="blue" iconType="material" :icon="IconPersonAdd" />
                </form>

                <template v-else-if="step === 'wrong-account'">
                    <p class="mb-5 text-sm">
                        You are signed in as <strong class="break-words">{{ auth.user?.email }}</strong>, but this
                        invitation is for someone else. Sign out to answer it with the right account.
                    </p>
                    <GlyphButton class="w-full" :disabled="busy" :loading="busy" label="Sign out" intent="secondary" @click="switchAccount" />
                </template>

                <template v-else-if="step === 'verify'">
                    <p class="mb-5 text-sm">
                        Verify your email address first. Open the link we sent you, then come back to this page.
                    </p>
                    <p v-if="linkSent" class="mb-4 text-sm text-blue" role="status">A new link is on its way.</p>
                    <GlyphButton class="w-full" :disabled="busy" :loading="busy" label="Resend verification email" intent="secondary"
                        @click="resendVerification" />
                </template>

                <div v-else class="flex flex-col items-center gap-4">
                    <GlyphButton class="w-full" :disabled="busy" :loading="busy" label="Accept invitation"
                        intent="success" iconType="material" :icon="IconCheck" @click="accept" />
                    <button type="button" class="cursor-pointer text-sm underline disabled:opacity-60" :disabled="busy"
                        @click="decline">
                        Decline
                    </button>
                </div>
            </template>

            <template #footer>
                <RouterLink v-if="step === 'sign-in'" :to="{ name: 'forgot-password' }" class="underline">
                    Forgot password?
                </RouterLink>
                <RouterLink v-else-if="['not-found', 'failed', 'closed', 'wrong-account'].includes(step)"
                    :to="{ name: 'home' }" class="underline">
                    Go to Taverns &amp; Tomes
                </RouterLink>
            </template>
        </AuthCard>
    </div>
</template>
