<script setup lang="ts">
import { useRoute } from 'vue-router'
import GlyphButton from '@/components/common/GlyphButton.vue'
import RpgIcon from '@/components/common/RpgIcon.vue'
import { PARTY_SHEET_SECTIONS, SHEET_SECTIONS } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// The sheet's side panel: who this is, and one button per section. Each button is a link to a
// child route, so sections can be bookmarked and the browser's back button works.
defineProps<{
    character: CharacterSheet
    // Someone else's character, opened from the campaign page: no Diary, and a way back.
    party?: boolean
}>()

const route = useRoute()
</script>

<template>
    <aside class="relative rounded-lg border border-timber bg-dark-brown p-4 text-parchment shadow-[0_12px_32px_#09060463]">
        <div aria-hidden="true" class="pointer-events-none absolute inset-1.5 rounded border border-gold/30"></div>

        <div class="relative flex items-center gap-4 xl:flex-col xl:gap-2 xl:text-center">
            <img
                v-if="character.profile_picture_url"
                :src="character.profile_picture_url"
                alt=""
                class="size-20 shrink-0 rounded-full border-2 border-gold object-cover xl:size-24"
            />
            <span v-else class="grid size-20 shrink-0 place-items-center rounded-full border-2 border-gold bg-leather text-4xl text-timber xl:size-24">
                <RpgIcon name="helmet" class="leading-none" />
            </span>
            <div class="min-w-0">
                <p class="font-kings text-3xl leading-tight break-words text-shine">{{ character.character_name }}</p>
                <p class="text-sm">Level {{ character.level }} {{ character.character_class.name }}</p>
            </div>
        </div>

        <nav aria-label="Character sheet sections" class="relative mt-5">
            <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1">
                <li v-for="s in party ? PARTY_SHEET_SECTIONS : SHEET_SECTIONS" :key="s.route">
                    <GlyphButton
                        :to="{ name: s.route }"
                        :label="s.label"
                        :icon="s.icon"
                        intent="success"
                        size="sm"
                        class="section-button"
                        :active="route.name === s.route"
                        :aria-current="route.name === s.route ? 'page' : undefined"
                    />
                </li>
            </ul>
        </nav>

        <div v-if="party" class="relative mt-4 border-t border-gold/30 pt-4">
            <GlyphButton
                :to="{ name: 'campaign' }" label="Back to the Party" icon="double-team"
                intent="secondary" size="sm" class="section-button"
            />
        </div>
    </aside>
</template>

<style scoped>
/* Full-width, left-aligned, and tall enough to tap. The extra classes are needed to win over
   GlyphButton's own .glyph-button.is-sm padding. */
.section-button.glyph-button.is-sm {
    display: flex;
    justify-content: flex-start;
    width: 100%;
    min-height: 44px;
    padding-inline: 10px 6px;
}
</style>
