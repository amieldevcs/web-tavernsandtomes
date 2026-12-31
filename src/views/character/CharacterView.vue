<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import GlyphButton from '@/components/common/GlyphButton.vue'
import SheetSidebar from '@/components/characters/sheet/SheetSidebar.vue'
import { fetchCharacterSheet } from '@/api/characters'
import { provideSheetEditor } from '@/composables/useSheetEditor'
import { useIsPhone } from '@/composables/useIsPhone'
import { useSwipe } from '@/composables/useSwipe'
import { PARTY_SHEET_SECTIONS, SHEET_SECTIONS } from '@/lib/characterSheet'
import { parseApiError } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import type { CharacterSheet } from '@/types/character'

// A character sheet: 3/4 sheet, 1/4 side panel. The current user's own at /characters, or a party
// member's at /party/:characterId (without the Diary). This page loads the character
// once and hands it to the open section (a child route, see the router), so switching section
// is instant. The router only lets you into /characters when you have a character.
const props = defineProps<{ characterId?: number }>()
const campaign = useCampaignStore()
const router = useRouter()

const character = ref<CharacterSheet | null>(null)
const error = ref('')
// Numbers each request, so a slow answer for the previous campaign can't replace a newer one.
let request = 0

async function load() {
    const id = props.characterId ?? campaign.current?.my_character_id
    const current = ++request
    character.value = null
    error.value = ''
    if (id == null) return
    try {
        const sheet = await fetchCharacterSheet(id)
        if (current === request) character.value = sheet
    } catch (e) {
        if (current === request) error.value = parseApiError(e).message
    }
}

// Anything edited on the sheet arrives here as the API's new version of it. The id check drops an
// answer that comes in after the campaign (and so the character) was switched.
provideSheetEditor((sheet) => {
    if (sheet.id !== character.value?.id) return
    character.value = sheet
    // The party list and the session page show class and picture too: re-read them.
    campaign.loadMembers(true)
}, computed(() => props.characterId === undefined))

// Also runs when the campaign is switched while the sheet is open: show that campaign's
// character, or go create one. (Not on logout, when there is no campaign at all.)
watch(
    () => props.characterId ?? campaign.current?.my_character_id,
    (id) => {
        if (id == null && campaign.hasCampaign) router.replace({ name: 'character-new' })
        else load()
    },
    { immediate: true },
)

// Campaign switched while looking at a party member: they belong to the old party.
watch(
    () => campaign.current?.campaign_id,
    () => {
        if (props.characterId !== undefined && campaign.hasCampaign) router.replace({ name: 'campaign' })
    },
)

// Phones: swipe to the next or previous section, in the order of the buttons (SheetSidebar.vue).
const isPhone = useIsPhone()
const route = useRoute()
const sheet = ref<HTMLElement | null>(null)
useSwipe(sheet, (step) => {
    // An open form (it has a save button) would lose what was typed.
    if (!isPhone.value || sheet.value?.querySelector('form [type="submit"]')) return
    const sections = props.characterId === undefined ? SHEET_SECTIONS : PARTY_SHEET_SECTIONS
    const next = sections[sections.findIndex((s) => s.route === route.name) + step]
    if (next) router.push({ name: next.route })
})
</script>

<template>
    <div v-if="character" class="grid grid-cols-1 items-start gap-6 xl:grid-cols-4">
        <div ref="sheet" data-motion class="sheet-frame parchment-sheet min-w-0 xl:col-span-3">
            <!-- key: a different character starts every section fresh (the diary's open form...) -->
            <RouterView v-slot="{ Component }">
                <component :is="Component" :key="character.id" :character="character" />
            </RouterView>
        </div>

        <!-- Beside the sheet from 1280px (xl): narrower, the glyph buttons' labels don't fit in a
             quarter. Below that it goes on top, so the buttons aren't under the whole sheet. -->
        <SheetSidebar :character="character" :party="characterId !== undefined" class="order-first xl:sticky xl:top-24 xl:order-none" />
    </div>

    <div v-else class="sheet-frame parchment-sheet grid min-h-80 place-items-center text-center">
        <div v-if="error" role="alert">
            <h2 class="font-tavern text-2xl font-bold text-leather">The sheet could not be opened</h2>
            <p class="mt-1 mb-4 text-sm text-leather">{{ error }}</p>
            <GlyphButton label="Try Again" intent="secondary" @click="load" />
        </div>
        <p v-else class="font-tavern text-xl text-almond" role="status">Unrolling the parchment…</p>
    </div>
</template>

<style scoped>
/* 9-slice frame: see the comment in sheet-frame.svg. The parchment is laid out from
   the border's outer edge (border-box), otherwise it would restart, with a visible seam, where
   the border begins. For the same reason .parchment-sheet's inner shadow is dropped. */
.sheet-frame {
    background-origin: border-box;
    box-shadow: 0 5px 14px #0e090638;
    border: 44px solid transparent;
    border-image: url('../../assets/app/sheet-frame.svg') 60 / 44px stretch;
    border-radius: 4px;
}

@media (max-width: 1279.98px) {
    .sheet-frame {
        border-width: 28px;
        border-image-width: 28px;
    }
}
@media (max-width: 743.98px) {
    .sheet-frame {
        border-width: 13px;
        border-image-width: 13px;
    }
}
</style>
