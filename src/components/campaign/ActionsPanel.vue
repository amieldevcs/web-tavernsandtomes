<script setup lang="ts">
import { computed } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import PageActions from '@/components/common/PageActions.vue'
import { useCampaignRoles } from '@/composables/useCampaignRoles'
import { useIsCompact } from '@/composables/useIsCompact'
import type { PageAction } from '@/types/pageAction'
import { faDragon } from '@fortawesome/free-solid-svg-icons'
import IconHistoryEdu from '~icons/material-symbols/HistoryEdu'

// The campaign page's side panel. Same look as the character sheet's (SheetSidebar.vue).
// On phones and tablets there is no panel, but a round button that opens the same actions.
// Logging sessions and adding NPCs is the story writer's job, so only they and
// admins (who count as story writers, see useCampaignRoles) see those buttons.
// Notes are written in the character's Diary. Disabled = the feature doesn't exist yet; the full
// list is in NOT_WORKING_YET.md.
const { canSee } = useCampaignRoles()
const isStoryWriter = computed(() => canSee(['story_writer']))
const isCompact = useIsCompact()

const actions = computed<PageAction[]>(() => [
    ...(isStoryWriter.value ? [{ label: 'Log a Session', to: { name: 'game-sessions', query: { new: '1' } }, intent: 'success' as const, icon: 'vial' }] : []),
    { label: 'Create Quest', disabled: true, intent: 'success', tone: 'blue', icon: faDragon, iconType: 'fontawesome' },
    ...(isStoryWriter.value ? [{ label: 'Add NPC', disabled: true, icon: IconHistoryEdu, iconType: 'material' as const }] : []),
    { label: 'Add Notes', to: { name: 'character-diary' }, tone: 'purple', icon: IconHistoryEdu, iconType: 'material' },
])
</script>

<template>
    <PageActions v-if="isCompact" :actions="actions" />
    <aside v-else aria-labelledby="actions-title" class="relative rounded-lg border border-timber bg-dark-brown p-4 text-parchment shadow-[0_12px_32px_#09060463]">
        <div aria-hidden="true" class="pointer-events-none absolute inset-1.5 rounded border border-gold/30"></div>

        <h2 id="actions-title" class="relative text-center font-kings text-3xl leading-tight text-shine">Actions</h2>

        <ul class="relative mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
            <li v-for="a in actions" :key="a.label">
                <GlyphButton
                    :to="a.to" :label="a.label" :icon="a.icon" :iconType="a.iconType ?? 'rpg'" :intent="a.intent ?? 'secondary'" :tone="a.tone"
                    size="sm" class="action-button" :disabled="a.disabled || undefined" :title="a.disabled ? 'Coming soon' : undefined" @click="a.onClick?.()"
                />
            </li>
        </ul>
    </aside>
</template>

<style scoped>
/* Full-width, left-aligned, and tall enough to tap. The extra classes are needed to win over
   GlyphButton's own .glyph-button.is-sm padding. */
.action-button.glyph-button.is-sm {
    display: flex;
    justify-content: flex-start;
    width: 100%;
    min-height: 44px;
    padding-inline: 10px 6px;
}
</style>
