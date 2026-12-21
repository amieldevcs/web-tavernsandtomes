<script setup lang="ts">
import { computed } from 'vue'
import CharacterPortrait from '@/components/characters/sheet/CharacterPortrait.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import Separator2 from '@/components/elements/Separator2.vue'
import { racialLanguages } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// Section 1: who the character is.
const props = defineProps<{ character: CharacterSheet }>()

const facts = computed(() => [
    { label: 'Level', value: String(props.character.level) },
    { label: 'Race', value: props.character.race.name },
    { label: 'Alignment', value: props.character.alignment },
])
const languages = computed(() => racialLanguages(props.character.race_traits))
</script>

<template>
    <div class="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <CharacterPortrait :src="character.character_image_url" :name="character.character_name" />

        <div class="min-w-0">
            <header class="text-center">
                <h2 class="font-kings text-5xl leading-tight break-words text-maroon sm:text-6xl">{{ character.character_name }}</h2>
                <p class="font-kings text-2xl text-leather">
                    {{ character.character_class.name }}<template v-if="character.subclass">, {{ character.subclass.name }}</template>
                </p>
                <Separator2 padding="pt-2 pb-4" />
            </header>

            <SheetPanel title="Character Record" icon="scroll-unfurled">
                <dl class="divide-y divide-paper-edge/50">
                    <div v-for="f in facts" :key="f.label" class="flex items-baseline gap-4 py-2">
                        <dt class="w-28 shrink-0 font-playfair font-bold text-maroon">{{ f.label }}</dt>
                        <dd class="min-w-0 text-ink">{{ f.value }}</dd>
                    </div>
                    <div class="flex items-baseline gap-4 py-2">
                        <dt class="w-28 shrink-0 font-playfair font-bold text-maroon">Languages</dt>
                        <dd v-if="languages.length" class="flex min-w-0 flex-wrap gap-1.5">
                            <span v-for="l in languages" :key="l" class="border border-paper-edge bg-cream/70 px-2 py-0.5 text-sm text-ink">{{ l }}</span>
                        </dd>
                        <dd v-else class="text-sm text-almond">None recorded for this race.</dd>
                    </div>
                </dl>
            </SheetPanel>
        </div>

        <SheetPanel title="Biography" icon="book" class="md:col-span-2">
            <p v-if="character.character_biography" class="mx-auto max-w-[70ch] leading-7 break-words whitespace-pre-line text-ink">{{ character.character_biography }}</p>
            <p v-else class="text-center text-sm text-almond">No biography was written for this character.</p>
        </SheetPanel>
    </div>
</template>
