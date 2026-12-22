<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import CharacterPortrait from '@/components/characters/sheet/CharacterPortrait.vue'
import ClassLevelsPanel from '@/components/characters/sheet/ClassLevelsPanel.vue'
import PicturesForm from '@/components/characters/sheet/PicturesForm.vue'
import RecordForm from '@/components/characters/sheet/RecordForm.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import Separator2 from '@/components/elements/Separator2.vue'
import { useSheetEditable } from '@/composables/useSheetEditor'
import { classNames, spokenLanguages } from '@/lib/characterSheet'
import type { CharacterSheet } from '@/types/character'

// Section 1: who the character is.
const props = defineProps<{ character: CharacterSheet }>()

const facts = computed(() => [
    { label: 'Level', value: String(props.character.level) },
    { label: 'Race', value: props.character.race.name },
    { label: 'Class', value: classNames(props.character, true) },
    { label: 'Subclass', value: props.character.classes.map((k) => k.subclass?.name).filter(Boolean).join(' / ') || 'None yet' },
    { label: 'Alignment', value: props.character.alignment },
])
const languages = computed(() => spokenLanguages(props.character))

const editable = useSheetEditable()
const editingRecord = ref(false)
const editingPictures = ref(false)
</script>

<template>
    <div class="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <SheetPanel v-if="editingPictures" title="Pictures" icon="helmet" class="md:col-span-2">
            <PicturesForm :character="character" @done="editingPictures = false" />
        </SheetPanel>

        <div>
            <CharacterPortrait :src="character.character_image_url" :name="character.character_name" />
            <div v-if="editable && !editingPictures" class="mt-6 text-center">
                <GlyphButton label="Change Pictures" size="sm" intent="secondary" icon="quill-ink" @click="editingPictures = true" />
            </div>
        </div>

        <div class="min-w-0">
            <header class="text-center">
                <h2 class="font-kings text-5xl leading-tight break-words text-maroon sm:text-6xl">{{ character.character_name }}</h2>
                <p class="font-kings text-2xl text-leather">
                    {{ classNames(character, true) }}<template v-if="character.classes.length === 1 && character.subclass">, {{ character.subclass.name }}</template>
                </p>
                <Separator2 padding="pt-2 pb-4" />
            </header>

            <SheetPanel title="Character Record" icon="scroll-unfurled">
                <RecordForm v-if="editingRecord" :character="character" @done="editingRecord = false" />
                <template v-else>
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
                        <dd v-else class="text-sm text-almond">None recorded.</dd>
                    </div>
                </dl>
                <div v-if="editable" class="mt-3 flex justify-end">
                    <GlyphButton label="Edit Record" size="sm" intent="secondary" icon="quill-ink" @click="editingRecord = true" />
                </div>
                </template>
            </SheetPanel>
        </div>

        <!-- Levelling and multiclassing start at level 2; the record above takes a new character there. -->
        <ClassLevelsPanel v-if="character.level > 1" :character="character" class="md:col-span-2" />

        <!-- TODO (future): milestones. A "Milestone" button per character will push what happened in
             the story into this biography. Not started: it needs its own design first. -->
        <SheetPanel title="Biography" icon="book" class="md:col-span-2">
            <p v-if="character.character_biography" class="mx-auto max-w-[70ch] leading-7 break-words whitespace-pre-line text-ink">{{ character.character_biography }}</p>
            <p v-else class="text-center text-sm text-almond">No biography was written for this character.</p>
        </SheetPanel>
    </div>
</template>
