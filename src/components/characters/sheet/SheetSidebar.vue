<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GlyphButton from '@/components/common/GlyphButton.vue'
import { PARTY_SHEET_SECTIONS, SHEET_SECTIONS, classNames } from '@/lib/characterSheet'
import { classBanner } from '@/lib/classBanners'
import type { CharacterSheet } from '@/types/character'

// The sheet's side panel: who this is, and one button per section. Each button is a link to a
// child route, so sections can be bookmarked and the browser's back button works.
const props = defineProps<{
    character: CharacterSheet
    // Someone else's character, opened from the campaign page: no Diary, and a way back.
    party?: boolean
}>()

const route = useRoute()
// The sheet only has the class's name; its slug is that name in lower case with dashes.
const banner = computed(() => classBanner(props.character.character_class.name.toLowerCase().replaceAll(' ', '-')))
</script>

<template>
    <aside class="relative overflow-hidden rounded-lg border border-timber bg-dark-brown text-parchment shadow-[0_12px_32px_#09060463]">
        <!-- The banner of the starting class. A fade into the panel's own colour keeps the name
             readable on any artwork; the light tint over the whole picture calms bright ones. -->
        <header class="relative flex h-28 items-end md:h-44 xl:aspect-[3/2] xl:h-auto">
            <img v-if="banner" :src="banner" alt="" class="absolute inset-0 size-full object-cover object-[50%_35%]" />
            <div aria-hidden="true" class="absolute inset-0 bg-dark-brown/25"></div>
            <div aria-hidden="true" class="absolute inset-0 bg-linear-to-t from-dark-brown via-dark-brown/60 via-45% to-transparent"></div>
            <div class="relative min-w-0 px-5 pb-1 text-left [text-shadow:0_1px_3px_#000c]">
                <p class="font-kings text-3xl leading-tight break-words text-shine">{{ character.character_name }}</p>
                <p class="text-sm">Level {{ character.level }} {{ classNames(character) }}</p>
            </div>
        </header>

        <nav aria-label="Character sheet sections" class="relative p-3 md:p-4">
            <ul class="grid auto-cols-fr grid-flow-col gap-1.5 md:grid-flow-row md:grid-cols-2 md:gap-2 lg:grid-cols-3 xl:grid-cols-1">
                <li v-for="s in party ? PARTY_SHEET_SECTIONS : SHEET_SECTIONS" :key="s.route">
                    <GlyphButton
                        :to="{ name: s.route }"
                        :label="s.label"
                        :icon="s.icon"
                        intent="success"
                        size="sm"
                        phoneIcon
                        class="section-button"
                        :active="route.name === s.route"
                        :aria-current="route.name === s.route ? 'page' : undefined"
                    />
                </li>
            </ul>
        </nav>

        <div v-if="party" class="relative mx-4 mb-4 border-t border-gold/30 pt-4">
            <GlyphButton
                :to="{ name: 'campaign' }" label="Back to the Party" icon="double-team"
                intent="secondary" size="sm" class="section-button"
            />
        </div>

        <!-- Last, so the thin gold line is drawn over the banner too. -->
        <div aria-hidden="true" class="pointer-events-none absolute inset-1.5 rounded border border-gold/30"></div>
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
/* Phones: all sections in one row, only their icons (the page itself shows the name). */
@media (max-width: 767.98px) {
    .section-button.glyph-button.is-phone-icon {
        justify-content: center;
        min-width: 0;
        padding-inline: 0;
    }
}
</style>
