<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import Panel from '@/components/elements/Panel.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconSave from '~icons/material-symbols/Save'
import InvitationList from '@/components/campaign/InvitationList.vue'
import { updateCampaign } from '@/api/campaign'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import { useCampaignInvitations } from '@/composables/useCampaignInvitations'
import { useToastStore } from '@/stores/toast'

const campaign = useCampaignStore()
const current = computed(() => campaign.current)
const campaignId = computed(() => current.value?.campaign_id)

// After Start the details are frozen (the API also refuses with a 403).
// Invites stay open, so the invitation list below keeps working.
const locked = computed(() => current.value?.is_started ?? false)

const form = reactive({ campaign_name: '', description: '', ruleset: '2014' })

// Fill (or refill, after a campaign switch) the form from the current campaign.
watch(current, (c) => {
    form.campaign_name = c?.campaign_name ?? ''
    form.description = c?.description ?? ''
    form.ruleset = c?.ruleset ?? '2014'
}, { immediate: true })

const saving = ref(false)
const message = ref('')
const saved = ref(false)
const errors = ref<FieldErrors>({})
const toast = useToastStore()

async function save() {
    if (saving.value || locked.value || !campaignId.value) return
    saving.value = true
    message.value = ''
    saved.value = false
    errors.value = {}
    try {
        // Keep the store in sync so the banner and switcher show the new name at once.
        campaign.current = await updateCampaign(campaignId.value, { ...form })
        saved.value = true
        toast.success('Campaign saved', campaign.current?.campaign_name)
    } catch (error) {
        const parsed = parseApiError(error)
        toast.error('Could not save the campaign', parsed.message)
        message.value = parsed.message
        errors.value = parsed.fields
    } finally {
        saving.value = false
    }
}

// Each piece is a ref (or function), destructured so the template can use them directly.
const {
    invitations, loading: invitesLoading, loadError, actionError, cancelling, cancel,
} = useCampaignInvitations(campaignId)

const inputClass = 'block py-2.5 px-0 w-full text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer disabled:opacity-60 disabled:cursor-not-allowed'
const labelClass = 'absolute text-body font-tavern font-bold text-stone duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-red peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6'
</script>

<template>
<div class="mb-5 max-w-[800px] w-full mx-auto flex flex-col gap-5">
    <Panel v-if="!current">
        <p class="text-sm text-stone">You don't have a campaign yet.</p>
    </Panel>

    <Panel v-else-if="!current.is_admin">
        <p class="text-sm text-stone">Only a campaign admin can edit this campaign.</p>
    </Panel>

    <template v-else>
        <Panel>
            <h2 class="font-tavern text-xl font-bold text-almond mb-5">Edit Campaign</h2>

            <p v-if="locked" class="mb-5 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-sm text-ink">
                This campaign has started, so its details can no longer be changed.
                You can still <RouterLink :to="{ name: 'campaign-invite' }" class="underline">invite players</RouterLink>.
            </p>

            <form @submit.prevent="save">
                <!-- fieldset disabled = every input inside is disabled in one place -->
                <fieldset :disabled="locked || saving">
                    <div class="relative z-0 w-full mb-5 group">
                        <input id="campaign_name" v-model="form.campaign_name" type="text" :class="inputClass" placeholder=" " required />
                        <label for="campaign_name" :class="labelClass">Campaign Name</label>
                        <p v-if="errors.campaign_name" class="mt-1 text-xs text-red">{{ errors.campaign_name[0] }}</p>
                    </div>

                    <div class="relative z-0 w-full mb-5 group">
                        <textarea id="campaign_description" v-model="form.description" :class="inputClass" placeholder=" " required></textarea>
                        <label for="campaign_description" :class="labelClass">Description</label>
                        <p v-if="errors.description" class="mt-1 text-xs text-red">{{ errors.description[0] }}</p>
                    </div>

                    <div class="relative z-0 w-full mb-5 group">
                        <select id="campaign_ruleset" v-model="form.ruleset" :class="inputClass">
                            <option>2014</option>
                            <option>2024</option>
                        </select>
                        <label for="campaign_ruleset" :class="labelClass">Ruleset</label>
                        <p v-if="errors.ruleset" class="mt-1 text-xs text-red">{{ errors.ruleset[0] }}</p>
                    </div>

                    <!-- Only a note: choosing needs to know which monsters are the same, so it comes with the bestiary. -->
                    <p class="mb-5 text-xs text-stone"><b>Enemy initiative:</b> one roll for all enemies. Choosing one for each group, or one for each enemy, comes with the bestiary.</p>
                </fieldset>

                <p v-if="message" class="mb-3 text-sm text-red" role="alert">{{ message }}</p>
                <p v-else-if="saved" class="mb-3 text-sm text-jade" role="status">Campaign saved.</p>

                <div v-if="!locked" class="flex">
                    <GlyphButton
                        type="submit"
                        class="ms-auto"
                        :disabled="saving"
                        :loading="saving" :label="saving ? 'Saving…' : 'Save Changes'"
                        intent="success"
                        iconType="material"
                        :icon="IconSave"
                    />
                </div>
            </form>
        </Panel>

        <Panel>
            <div class="mb-3 flex items-center justify-between">
                <h3 class="font-tavern text-lg font-bold text-almond">Invited Players</h3>
                <RouterLink :to="{ name: 'campaign-invite' }" class="text-sm underline text-stone">Invite more</RouterLink>
            </div>
            <p v-if="actionError" class="mb-3 text-sm text-red" role="alert">{{ actionError }}</p>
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
