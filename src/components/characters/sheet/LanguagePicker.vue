<script setup lang="ts">
import { computed, ref } from 'vue'
import { LANGUAGES } from '@/lib/characterSheet'

// Tick the languages the character speaks, or type one that isn't in the list (homebrew).
const model = defineModel<string[]>({ required: true })

const custom = computed(() => model.value.filter((l) => !LANGUAGES.includes(l)))
const other = ref('')

function toggle(language: string) {
    model.value = model.value.includes(language)
        ? model.value.filter((l) => l !== language)
        : [...model.value, language]
}

function addOther() {
    const name = other.value.trim()
    if (!name) return
    // "elvish" typed by hand is the Elvish from the list, not a second language.
    const listed = LANGUAGES.find((l) => l.toLowerCase() === name.toLowerCase()) ?? name
    if (!model.value.some((l) => l.toLowerCase() === listed.toLowerCase())) model.value = [...model.value, listed]
    other.value = ''
}
</script>

<template>
    <div role="group" aria-label="Languages">
        <div class="flex flex-wrap gap-1.5">
            <button
                v-for="l in [...LANGUAGES, ...custom]" :key="l" type="button"
                class="border px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold"
                :class="model.includes(l) ? 'border-maroon bg-maroon text-cream' : 'border-paper-edge bg-cream/60 text-leather hover:border-maroon'"
                :aria-pressed="model.includes(l)" @click="toggle(l)"
            >{{ l }}</button>
        </div>
        <div class="mt-2 flex items-end gap-3">
            <input
                v-model="other" type="text" maxlength="50" placeholder="Another language…" aria-label="Another language"
                class="min-w-0 flex-1 border-0 border-b-2 border-stone bg-transparent px-0 py-1 text-sm focus:border-gold focus:ring-0 focus:outline-none"
                @keydown.enter.prevent="addOther"
            />
            <button type="button" class="p-1 text-sm text-maroon underline disabled:opacity-50" :disabled="!other.trim()" @click="addOther">Add</button>
        </div>
    </div>
</template>
