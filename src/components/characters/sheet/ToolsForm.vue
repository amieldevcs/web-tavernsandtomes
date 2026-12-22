<script setup lang="ts">
import { computed, ref } from 'vue'
import SearchSelect, { type SearchOption } from '@/components/common/SearchSelect.vue'
import FormActions from './FormActions.vue'
import { updateCharacter } from '@/api/characters'
import { useSheetEditor } from '@/composables/useSheetEditor'
import type { CharacterSheet, ToolGrant } from '@/types/character'

// Picks the tools a race or class lets the player choose: one dropdown per pick. Leaving one empty
// is fine, it can be chosen later.
const props = defineProps<{ character: CharacterSheet }>()
const emit = defineEmits<{ done: [] }>()

const { saving, errors, message, save } = useSheetEditor()

const choices = computed(() => props.character.tool_grants.filter((g) => g.choose > 0))
// grant id => one slot per pick, null = still empty.
const picks = ref<Record<number, (number | null)[]>>(Object.fromEntries(
    choices.value.map((g) => [g.id, Array.from({ length: g.choose }, (_, i) => g.tools[i]?.id ?? null)])))

const fixed = computed(() => props.character.tool_grants.filter((g) => g.choose === 0).flatMap((g) => g.tools.map((t) => t.id)))

// A tool counts once, so the ones the character already has or picked elsewhere aren't offered.
function options(grant: ToolGrant, slot: number): SearchOption[] {
    const own = picks.value[grant.id]![slot]
    const taken = [...fixed.value, ...Object.values(picks.value).flat()].filter((id) => id !== own)
    return grant.options.filter((o) => !taken.includes(o.id)).map((o) => ({ value: o.id, label: o.name }))
}

const problem = computed(() => Object.values(errors.value)[0]?.[0] ?? message.value)

async function submit() {
    const tool_choices = choices.value.map((g) => ({
        grant_id: g.id,
        item_ids: picks.value[g.id]!.filter((id) => id !== null),
    }))
    if (await save(() => updateCharacter(props.character.id, { tool_choices }), 'Tools saved')) emit('done')
}
</script>

<template>
    <form novalidate aria-label="Choose tools" class="grid gap-4" @submit.prevent="submit">
        <fieldset v-for="g in choices" :key="g.id">
            <legend class="font-playfair font-bold text-maroon">{{ g.source }}: choose {{ g.choose }}</legend>
            <p v-if="!g.options.length" class="text-sm text-almond">The item catalog has no tools for this yet.</p>
            <div v-else class="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                <SearchSelect
                    v-for="(_, i) in picks[g.id]" :id="`tool-${g.id}-${i}`" :key="i" v-model="picks[g.id]![i]!"
                    :options="options(g, i)" placeholder="Choose a tool…" :aria-label="`${g.source} tool ${i + 1}`"
                />
            </div>
        </fieldset>
        <FormActions label="Save Tools" :saving="saving" :message="problem" @cancel="emit('done')" />
    </form>
</template>
