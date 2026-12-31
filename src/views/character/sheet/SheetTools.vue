<script setup lang="ts">
import { computed, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import PageActions from '@/components/common/PageActions.vue'
import EquipmentProficienciesPanel from '@/components/characters/sheet/EquipmentProficienciesPanel.vue'
import SheetHeading from '@/components/characters/sheet/SheetHeading.vue'
import SheetPanel from '@/components/characters/sheet/SheetPanel.vue'
import ToolsForm from '@/components/characters/sheet/ToolsForm.vue'
import { useIsPhone } from '@/composables/useIsPhone'
import { useSheetEditable } from '@/composables/useSheetEditor'
import { formatModifier } from '@/lib/abilities'
import { classNames, knownTools, openToolChoices, proficiencyParts } from '@/lib/characterSheet'
import { total } from '@/lib/itemBonuses'
import { reveal } from '@/lib/reveal'
import type { PageAction } from '@/types/pageAction'
import type { CharacterSheet } from '@/types/character'

// Section 5: the armor, weapons and tools the race and the classes give training with. Some tools
// are fixed, some the player chooses.
const props = defineProps<{ character: CharacterSheet }>()

const editable = useSheetEditable()
const editing = ref(false)

const tools = computed(() => knownTools(props.character.tool_grants))
const open = computed(() => openToolChoices(props.character.tool_grants))
const hasChoice = computed(() => props.character.tool_grants.some((g) => g.choose > 0))

// The round button on phones. Not over an open form.
const isPhone = useIsPhone()
const toolsPanel = ref<InstanceType<typeof SheetPanel> | null>(null)
const actions = computed<PageAction[]>(() => (editable.value && hasChoice.value && !editing.value
    ? [{ label: 'Choose Tools', icon: 'anvil', onClick: () => { editing.value = true; reveal(toolsPanel.value) } }]
    : []))
</script>

<template>
    <PageActions v-if="isPhone" :actions="actions" />
    <SheetHeading title="Proficiencies" eyebrow="The work of skilled hands" />

    <div class="grid min-w-0 gap-6">
        <EquipmentProficienciesPanel :character="character" />

        <SheetPanel ref="toolsPanel" title="Tools" icon="anvil">
            <ToolsForm v-if="editing" :character="character" @done="editing = false" />
            <template v-else>
                <p v-if="!character.tool_grants.length" class="py-4 text-center text-sm text-almond">
                    {{ character.race.name }} and {{ classNames(character) }} don't give any tool proficiencies.
                </p>

                <div v-if="editable && hasChoice" class="mb-2 flex justify-end">
                    <GlyphButton label="Choose Tools" size="sm" intent="secondary" icon="quill-ink" phoneIcon @click="editing = true" />
                </div>

                <ul v-if="tools.length" class="grid gap-x-8 md:grid-cols-2">
                    <li v-for="t in tools" :key="t.name" class="flex items-center justify-between gap-4 border-b border-paper-edge py-2.5">
                        <div class="min-w-0">
                            <p class="font-tavern text-lg leading-tight text-ink">{{ t.name }}</p>
                            <p class="text-xs text-almond">{{ t.sources.join(', ') }}</p>
                        </div>
                        <p class="font-bold text-ink">{{ formatModifier(total(proficiencyParts(character))) }}</p>
                    </li>
                </ul>
                <p v-if="tools.length" class="mt-3 text-xs text-almond">
                    Add this bonus to an ability check made with the tool. Your DM says which ability.
                </p>

                <p v-for="o in open" :key="o.source" class="mt-3 text-center text-sm text-maroon">
                    {{ o.source }}: {{ o.count }} {{ o.count === 1 ? 'tool' : 'tools' }} still to choose.
                </p>
            </template>
        </SheetPanel>
    </div>
</template>
