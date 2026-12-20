<script setup lang="ts">
import { ref, type Component, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Panel from "@/components/elements/Panel.vue";
import InviteMembers from '@/components/campaign/InviteMembers.vue';
import { createCampaign, sendInvitations } from '@/api/campaign';
import type { Campaign } from '@/types/campaign';
import { parseApiError, type FieldErrors } from '@/lib/error';
import GlyphButton from '@/components/common/GlyphButton.vue'
import { faPenClip } from '@fortawesome/free-solid-svg-icons';
import { useToastStore } from '@/stores/toast'

const router = useRouter();

const form = reactive({
    campaign_name: '',
    description: '',
    ruleset: '2014'
})

const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

// The InviteMembers child exposes its email list (and clear()) through defineExpose
const inviteComponent = ref<InstanceType<typeof InviteMembers> | null>(null)

// Remembered after the first successful create, so a retry after a failed invite
// only resends the invitations instead of creating a second campaign.
const created = ref<Campaign | null>(null)
const inviteFailed = ref(false)
const toast = useToastStore()

async function submit() {
    if( loading.value ) return //ignore double clicks

    loading.value = true
    message.value = ''
    errors.value = {}
    inviteFailed.value = false

    try {
        created.value ??= await createCampaign({
            campaign_name: form.campaign_name,
            description: form.description,
            ruleset: form.ruleset
        })
    } catch (error) {
        const parsed = parseApiError(error)
        message.value = parsed.message
        errors.value = parsed.fields
        toast.error('Could not create the campaign', parsed.message)
        loading.value = false
        return
    }

    // The campaign exists now. Send the invite emails (if any) as a second request.
    const emails = inviteComponent.value?.emails ?? []

    if (emails.length > 0) {
        try {
            await sendInvitations(created.value.campaign_id, emails)
            inviteComponent.value?.clear()
        } catch (error) {
            // Stay on the page so nothing is lost: submitting again retries only the invites.
            inviteFailed.value = true
            message.value = `Campaign created, but the invitations could not be sent: ${parseApiError(error).message}`
            toast.warning('Campaign created, invitations failed', 'Submit again to retry the invitations.')
            loading.value = false
            return
        }
    }

    loading.value = false
    toast.success('Campaign created', created.value.campaign_name)

    // The API already made this the current campaign, so show the campaign page
    await router.push({ name: 'campaign' })
}

</script>
<template>

<div class="mb-5 max-w-[800px] w-full mx-auto">
    <Panel>
        <form @submit.prevent="submit" class="mx-auto">
            <div class="relative z-0 w-full mb-5 group">
                <input type="text" name="campaign_name" v-model="form.campaign_name" id="campaign_name" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer" placeholder=" " required />
                <label for="campaign_name" class="absolute text-body font-tavern font-bold text-stone duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Campaign Name</label>
            </div>

            <div class="relative z-0 w-full mb-5 group">
                <textarea type="text" name="campaign_description" v-model="form.description" id="campaign_description" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer" placeholder=" " required></textarea>
                <label for="campaign_description" class="absolute text-body font-tavern font-bold text-stone duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Description</label>
            </div>

            <div class="relative z-0 w-full mb-5 group">
                <select type="text" v-model="form.ruleset" name="campaign_ruleset" id="campaign_ruleset" class="block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer">
                    <option>2014</option>
                    <option>2024</option>
                </select>
                <label for="campaign_ruleset" class="absolute text-body font-tavern font-bold text-stone duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">Ruleset</label>
            </div>
            
            <!-- <button type="submit" :disabled="loading" class="text-white bg-blue hover:bg-cyan rounded box-border border-transparent focusring-4 px-4 py-2 flex gap-2 items-center">
                {{ loading ? 'Creating…' : 'Create Campaign' }}
            </button> -->

            <InviteMembers ref="inviteComponent" class="mb-3"/>

            <p v-if="message" class="mb-3 text-sm text-red" role="alert">{{ message }}</p>

            <div class="flex items-center gap-3">
                <!-- Invites failed: let the user carry on without them -->
                <RouterLink v-if="inviteFailed" :to="{ name: 'campaign' }" class="text-sm underline text-stone">
                    Skip invitations for now
                </RouterLink>

                <GlyphButton
                    type="submit"
                    class="ms-auto"
                    :disabled="loading"
                    :label="loading ? (created ? 'Sending invites…' : 'Creating…') : (inviteFailed ? 'Retry invitations' : 'Create Campaign')"
                    intent="success"
                    iconType="fontawesome"
                    :icon="faPenClip"
                />
            </div>
        </form>
    </Panel>
</div>

</template>