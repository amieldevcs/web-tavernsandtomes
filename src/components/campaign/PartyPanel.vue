<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import Panel from '@/components/elements/Panel.vue'
import Separator2 from '@/components/elements/Separator2.vue'
import GuildEmblem from '@/components/campaign/GuildEmblem.vue'
import GuildForm from '@/components/campaign/GuildForm.vue'
import PartyCard from '@/components/campaign/PartyCard.vue'
import { useCampaignRoles } from '@/composables/useCampaignRoles'
import { heroesFirst } from '@/lib/characters'
import { useCampaignStore } from '@/stores/campaign'

// The party on the campaign page: the guild they travel as, and a card for everyone in it.
const campaign = useCampaignStore()
const { canSee } = useCampaignRoles()

// Same rule as CampaignPolicy::manageGuild.
const canEditGuild = computed(() => canSee(['admin', 'story_writer']))
const hasGuild = computed(() => !!(campaign.current?.guild_name || campaign.current?.guild_emblem_url))
const editing = ref(false)

const members = computed(() => heroesFirst(campaign.members))

// Fresh on every visit, unlike the cached chips: levels and pictures change during play. The
// old cards stay up while it loads.
onMounted(() => campaign.loadMembers(true))
watch(
    () => campaign.current?.campaign_id,
    () => {
        editing.value = false
        campaign.loadMembers()
    },
)
</script>

<template>
    <Panel>
        <section aria-labelledby="party-title">
            <GuildForm v-if="editing && campaign.current" :campaign="campaign.current" @done="editing = false" />

            <header v-else class="flex flex-wrap items-center gap-5">
                <GuildEmblem v-if="hasGuild" :src="campaign.current?.guild_emblem_url ?? null" />
                <div class="min-w-44 flex-1">
                    <h2 id="party-title" class="font-kings text-4xl leading-tight break-words text-maroon">
                        {{ campaign.current?.guild_name || 'The Party' }}
                    </h2>
                    <p class="text-sm text-almond">{{ campaign.memberCount }} {{ campaign.memberCount === 1 ? 'member' : 'members' }}</p>
                </div>
                <GlyphButton
                    v-if="canEditGuild" size="sm" intent="secondary" icon="shield" phoneIcon
                    :label="hasGuild ? 'Edit Guild' : 'Add Guild'" @click="editing = true"
                />
            </header>

            <Separator2 padding="pt-3 pb-6" />

            <p v-if="campaign.loadingMembers && !members.length" class="py-8 text-center text-almond" role="status">Gathering the party…</p>

            <div v-else-if="campaign.membersError && !members.length" class="py-8 text-center" role="alert">
                <p class="mb-3 text-sm text-leather">Could not load the party.</p>
                <GlyphButton label="Try Again" size="sm" intent="secondary" @click="campaign.loadMembers(true)" />
            </div>

            <ul v-else class="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                <li v-for="m in members" :key="m.id" class="mx-auto w-full max-w-sm">
                    <PartyCard :member="m" />
                </li>
            </ul>
        </section>
    </Panel>
</template>
