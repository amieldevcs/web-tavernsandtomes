<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SearchSelect from '@/components/common/SearchSelect.vue'
import { itemLabel, type PackLine } from '@/lib/startingEquipment'
import type { StartingPack } from '@/types/rules'

// What's inside a pack, with a way to change it: what a pack holds is up to the DM.
// The v-model is the player's version, null = the standard contents.
const changed = defineModel<PackLine[] | null>({ required: true })
const props = defineProps<{
    pack: StartingPack
    options: { id: number; name: string }[]
    id: string
    // Whether the option this pack belongs to is the chosen one. The button shows either way;
    // 'edit' asks the parent to choose it.
    active?: boolean
    disabled?: boolean
}>()
const emit = defineEmits<{ edit: [] }>()

const MAX = 999 // same as the API

const open = ref(false)
// Choosing another option closes the editor.
const editing = computed(() => open.value && props.active)
watch(() => props.active, (active) => { if (!active) open.value = false })

function toggle() {
    open.value = !open.value
    if (open.value) emit('edit')
}
const lines = computed<PackLine[]>(() =>
    changed.value ?? props.pack.items.map((i) => ({ id: i.id!, name: i.name, quantity: i.quantity })))
const addable = computed(() => props.options
    .filter((o) => !lines.value.some((l) => l.id === o.id))
    .map((o) => ({ value: o.id, label: o.name })))

function setQuantity(id: number, input: HTMLInputElement) {
    const quantity = Math.min(MAX, Math.max(1, Math.round(Number(input.value)) || 1))
    input.value = String(quantity) // Vue leaves the box alone when the number didn't change
    changed.value = lines.value.map((l) => (l.id === id ? { ...l, quantity } : l))
}

// A new key gives an empty search box again after each item.
const added = ref(0)
function add(id: number | null) {
    const item = props.options.find((o) => o.id === id)
    if (!item) return
    changed.value = [...lines.value, { ...item, quantity: 1 }]
    added.value++
}
</script>

<template>
    <div class="text-xs text-almond">
        <p>
            <span class="font-bold">{{ pack.name }}{{ changed ? ' (changed)' : '' }}:</span>
            {{ lines.length ? lines.map(itemLabel).join(', ') : 'empty' }}
        </p>
        <button v-if="!disabled" type="button" class="mt-1 underline hover:text-leather" :aria-expanded="editing" @click="toggle">
            {{ editing ? 'Done' : 'Edit pack' }}<span class="sr-only">: {{ pack.name }}</span>
        </button>

        <div v-if="editing" class="mt-2 grid gap-2">
            <p>Agree on changes with your DM.</p>
            <ul class="grid gap-1">
                <li v-for="l in lines" :key="l.id" class="flex items-center gap-2">
                    <!-- Enter would send the whole form, so it only confirms the number -->
                    <input
                        type="number" min="1" :max="MAX" :value="l.quantity" :aria-label="`How many: ${l.name}`"
                        class="w-16 rounded border border-paper-edge bg-cream/60 px-2 py-1 text-ink"
                        @change="setQuantity(l.id, $event.target as HTMLInputElement)"
                        @keydown.enter.prevent="setQuantity(l.id, $event.target as HTMLInputElement)"
                    />
                    <span class="min-w-0 flex-1 text-sm text-ink">{{ l.name }}</span>
                    <button
                        type="button" class="underline hover:text-red" :aria-label="`Remove ${l.name}`"
                        @click="changed = lines.filter((x) => x.id !== l.id)"
                    >
                        Remove
                    </button>
                </li>
            </ul>
            <SearchSelect
                :id="`${id}-add`" :key="added" :model-value="null" :options="addable"
                placeholder="Add an item…" :aria-label="`Add an item to the ${pack.name}`" @update:model-value="add"
            />
            <button v-if="changed" type="button" class="justify-self-start underline hover:text-leather" @click="changed = null">
                Back to the standard pack
            </button>
        </div>
    </div>
</template>
