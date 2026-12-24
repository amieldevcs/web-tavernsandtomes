<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SearchSelect from '@/components/common/SearchSelect.vue'
import PackEditor from './PackEditor.vue'
import { fetchStartingEquipment } from '@/api/rules'
import { catalogReady, itemLabel, startingDrafts, startingProgress, type PackLine, type StartingDraft } from '@/lib/startingEquipment'
import type { StartingChoice, StartingEquipment, StartingOption } from '@/types/rules'

// Choosing the starting items of a class. Used by character creation and by the Equipment page of
// a character that has none yet. The v-model has one draft per choice.
const drafts = defineModel<StartingDraft[]>({ required: true })
const props = defineProps<{ classId: number; raceId: number | null; subclassId: number | null }>()

const choices = ref<StartingChoice[]>([])
const packItems = ref<StartingEquipment['packItems']>([])
const state = ref<'loading' | 'error' | 'ready'>('loading')

let request = 0
async function load() {
    const mine = ++request
    state.value = 'loading'
    try {
        const { choices: loaded, packItems: items } = await fetchStartingEquipment(props.classId, props.raceId, props.subclassId)
        if (mine !== request) return // a newer class was asked for meanwhile
        choices.value = loaded
        packItems.value = items
        drafts.value = catalogReady(loaded) ? startingDrafts(loaded, drafts.value) : []
        state.value = 'ready'
    } catch {
        if (mine === request) state.value = 'error'
    }
}
watch(() => [props.classId, props.raceId, props.subclassId], load, { immediate: true })

const ready = computed(() => catalogReady(choices.value))
// The player's choices first, what they simply get last.
const open = computed(() => choices.value.filter((c) => c.options.length > 1))
const fixed = computed(() => choices.value.filter((c) => c.options.length === 1))

function draft(choice: number): StartingDraft | undefined {
    return drafts.value.find((d) => d.choice === choice)
}

function choose(choice: number, option: StartingOption) {
    drafts.value = drafts.value.map((d) =>
        d.choice === choice ? { ...d, option: option.option, picks: option.picks.map(() => null), packs: {} } : d)
}

function pick(choice: number, slot: number, id: number | null) {
    drafts.value = drafts.value.map((d) =>
        d.choice === choice ? { ...d, picks: d.picks.map((old, i) => (i === slot ? id : old)) } : d)
}

// null = back to the standard contents.
function changePack(choice: number, slug: string, contents: PackLine[] | null) {
    drafts.value = drafts.value.map((d) => {
        if (d.choice !== choice) return d
        const packs = { ...d.packs }
        if (contents) packs[slug] = contents
        else delete packs[slug]
        return { ...d, packs }
    })
}

// Everything in an option as short lines: "Shield", "20 × Arrow", "Any martial weapon", "15 gold".
function lines(o: StartingOption): string[] {
    return [
        ...o.items.map(itemLabel),
        ...o.picks.map((p) => p.label),
        ...o.packs.map((p) => p.name),
        ...(o.gold ? [`${o.gold} gold`] : []),
    ]
}
</script>

<template>
    <p v-if="state === 'loading'" class="text-sm text-almond" role="status">Opening the armory…</p>
    <p v-else-if="state === 'error'" class="text-sm text-red" role="alert">
        Could not load the starting items.
        <button type="button" class="underline" @click="load">Try again</button>
    </p>
    <p v-else-if="!choices.length" class="text-sm text-almond">This class has no starting items yet.</p>
    <p v-else-if="!ready" class="text-sm text-almond">The item catalog isn't filled yet, so there are no items to give.</p>

    <div v-else class="grid gap-6">
        <fieldset v-for="(c, n) in open" :key="c.choice">
            <legend class="mb-2 font-tavern text-lg font-bold text-almond">Choice {{ n + 1 }}</legend>
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div
                    v-for="o in c.options" :key="o.option"
                    class="rounded-md border-2 transition-colors"
                    :class="[
                        draft(c.choice)?.option === o.option ? 'border-gold bg-gold/10' : 'border-paper-edge bg-cream/50',
                        o.allowed ? 'hover:border-gold' : 'opacity-60',
                    ]"
                >
                    <label class="flex gap-3 p-3" :class="o.allowed ? 'cursor-pointer' : 'cursor-not-allowed'">
                        <input
                            type="radio" class="mt-1 accent-gold" :name="`starting-${c.choice}`" :value="o.option"
                            :checked="draft(c.choice)?.option === o.option" :disabled="!o.allowed"
                            @change="choose(c.choice, o)"
                        />
                        <span class="min-w-0 text-sm text-ink">
                            <span v-for="line in lines(o)" :key="line" class="block">{{ line }}</span>
                            <span v-if="!o.allowed" class="block text-xs text-red">Needs proficiency</span>
                        </span>
                    </label>
                    <div v-if="draft(c.choice)?.option === o.option && o.picks.length" class="grid gap-2 px-3 pb-3">
                        <SearchSelect
                            v-for="(p, i) in o.picks" :id="`starting-${c.choice}-${i}`" :key="i"
                            :model-value="draft(c.choice)?.picks[i] ?? null"
                            :options="p.options.map((x) => ({ value: x.id, label: x.name }))"
                            :placeholder="p.label" :aria-label="`${p.label} (${i + 1})`"
                            @update:model-value="pick(c.choice, i, $event)"
                        />
                    </div>
                    <template v-if="draft(c.choice)?.option === o.option">
                        <PackEditor
                            v-for="p in o.packs" :id="`starting-${c.choice}-${o.option}-${p.slug}`" :key="p.slug" class="px-3 pb-3"
                            :pack="p" :options="packItems" :model-value="draft(c.choice)?.packs[p.slug] ?? null"
                            @update:model-value="changePack(c.choice, p.slug, $event)"
                        />
                    </template>
                    <!-- Not chosen: only show what's inside -->
                    <template v-else>
                        <details v-for="p in o.packs" :key="p.slug" class="px-3 pb-3 text-xs text-almond">
                            <summary class="cursor-pointer">What's in the {{ p.name }}</summary>
                            {{ p.items.map(itemLabel).join(', ') }}
                        </details>
                    </template>
                </div>
            </div>
        </fieldset>

        <section v-if="fixed.length">
            <h4 class="mb-2 font-tavern text-lg font-bold text-almond">You also get</h4>
            <template v-for="c in fixed" :key="c.choice">
                <template v-for="o in c.options" :key="o.option">
                    <p class="text-sm text-ink">{{ [...o.items.map(itemLabel), ...o.packs.map((p) => p.name)].join(', ') }}</p>
                    <div v-if="o.picks.length" class="my-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <SearchSelect
                            v-for="(p, i) in o.picks" :id="`starting-${c.choice}-${i}`" :key="i"
                            :model-value="draft(c.choice)?.picks[i] ?? null"
                            :options="p.options.map((x) => ({ value: x.id, label: x.name }))"
                            :placeholder="p.label" :aria-label="`${p.label} (${i + 1})`"
                            @update:model-value="pick(c.choice, i, $event)"
                        />
                    </div>
                    <PackEditor
                        v-for="p in o.packs" :id="`starting-${c.choice}-${o.option}-${p.slug}`" :key="p.slug" class="mt-2"
                        :pack="p" :options="packItems" :model-value="draft(c.choice)?.packs[p.slug] ?? null"
                        @update:model-value="changePack(c.choice, p.slug, $event)"
                    />
                </template>
            </template>
        </section>

        <button
            v-if="startingProgress(drafts) !== 'empty'" type="button"
            class="justify-self-start text-sm text-almond underline hover:text-leather"
            @click="drafts = startingDrafts(choices)"
        >
            Clear choices
        </button>
    </div>
</template>
