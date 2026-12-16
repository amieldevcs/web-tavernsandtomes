<script setup lang="ts">
import { ref, type Component, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Panel from "@/components/elements/Panel.vue";
import InviteMembers from '@/components/campaign/InviteMembers.vue';
import { createCampaign } from '@/api/campaign';
import { parseApiError, type FieldErrors } from '@/lib/error';
import Buttons from '@/components/common/Buttons.vue';
import { faPenClip } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const router = useRouter();

const form = reactive({
    campaign_name: '',
    description: '',
    ruleset: '2014'
})

const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

async function submit() {
    if( loading.value ) return //ignore double clicks

    loading.value = true
    message.value = ''
    errors.value = {}

    try {
        const test = await createCampaign({
            campaign_name: form.campaign_name,
            description: form.description,
            ruleset: form.ruleset
        })

        // The API already made this the current campaign, so show the campaign page
        await router.push({ name: 'campaign'})

        return 
    } catch (error) {
        const parsed = parseApiError(error)
        message.value = parsed.message
        errors.value = parsed.fields
    } finally {
        loading.value = false
    }

}

const inviteComponent = ref(null)

// const sendInvitations = () => {
//     const emails = inviteComponent.value?.emails ?? []

//     console.log('Emails to invite:', emails)

//     // Later: Submit to Laravel using Inertia router
// }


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

            <Buttons type="submit" :disabled="loading" color="green" class="ms-auto">
                <FontAwesomeIcon :icon="faPenClip" class="fa-lg text-shine bg-charcoal p-1 rounded-full"/>
                <span>{{ loading ? 'Creating…' : 'Create Campaign' }}</span>
            </Buttons>
        </form>
    </Panel>
</div>

</template>