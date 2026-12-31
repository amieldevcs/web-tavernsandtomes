<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import GuildEmblem from '@/components/campaign/GuildEmblem.vue'
import { updateGuild } from '@/api/campaign'
import { parseApiError, type FieldErrors } from '@/lib/error'
import { useCampaignStore } from '@/stores/campaign'
import { useToastStore } from '@/stores/toast'
import type { Campaign } from '@/types/campaign'

// Name the guild and pick its emblem. Nothing is uploaded until Save.
const props = defineProps<{ campaign: Campaign }>()
const emit = defineEmits<{ (e: 'done'): void }>()

const store = useCampaignStore()
const toast = useToastStore()

const name = ref(props.campaign.guild_name ?? '')
const file = ref<File | null>(null)
const removed = ref(false)
const picker = ref<HTMLInputElement | null>(null)

// Same limits as the API (CampaignGuildRequest), so a wrong file is refused when it's picked.
const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_BYTES = 4 * 1024 * 1024

// A temporary local URL for the picked file. It holds the file in memory until revoked.
const preview = ref<string | null>(null)
function setFile(next: File | null) {
    if (preview.value) URL.revokeObjectURL(preview.value)
    preview.value = next ? URL.createObjectURL(next) : null
    file.value = next
}
onBeforeUnmount(() => setFile(null))

const shown = computed(() => preview.value ?? (removed.value ? null : props.campaign.guild_emblem_url))

const saving = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

function onPick(event: Event) {
    const input = event.target as HTMLInputElement
    const picked = input.files?.[0]
    input.value = '' // so picking the same file again still fires "change"
    if (!picked) return
    const problem = !ACCEPT.split(',').includes(picked.type) ? 'Use a JPG, PNG or WebP image.'
        : picked.size > MAX_BYTES ? 'That image is over 4 MB.' : null
    errors.value = problem ? { guild_emblem: [problem] } : {}
    if (!problem) setFile(picked)
}

function removeEmblem() {
    setFile(null)
    removed.value = true
}

async function save() {
    if (saving.value) return
    saving.value = true
    message.value = ''
    errors.value = {}
    const id = props.campaign.campaign_id
    try {
        const updated = await updateGuild(id, {
            guild_name: name.value.trim(),
            guild_emblem: file.value,
            remove_emblem: removed.value,
        })
        // Ignore the answer if the campaign was switched in the meantime.
        if (store.current?.campaign_id === id) store.current = updated
        toast.success('Guild saved', updated.guild_name ?? undefined)
        emit('done')
    } catch (e) {
        const parsed = parseApiError(e)
        errors.value = parsed.fields
        if (!Object.keys(parsed.fields).length) message.value = parsed.message
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <form class="flex flex-wrap items-start gap-5" @submit.prevent="save">
        <div class="flex flex-col items-center gap-2">
            <GuildEmblem :src="shown" />
            <input ref="picker" type="file" :accept="ACCEPT" class="sr-only" tabindex="-1" aria-label="Guild emblem file" @change="onPick" />
            <div class="flex gap-3 text-sm">
                <button type="button" class="text-leather underline hover:text-maroon" @click="picker?.click()">{{ shown ? 'Change emblem' : 'Choose emblem' }}</button>
                <button v-if="shown" type="button" class="text-maroon underline hover:text-leather" @click="removeEmblem">Remove</button>
            </div>
        </div>

        <div class="min-w-60 flex-1">
            <label for="guild_name" class="font-tavern font-bold text-leather">Guild name</label>
            <input
                id="guild_name" v-model="name" type="text" maxlength="100" placeholder="Name your company"
                :aria-invalid="!!errors.guild_name"
                class="block w-full border-0 border-b-2 border-paper-edge bg-transparent px-0 py-2 font-kings text-3xl text-ink focus:border-gold focus:ring-0 focus:outline-none"
            />
            <p class="mt-1 text-xs text-almond">Emblem: JPG, PNG or WebP, up to 4 MB. Square works best.</p>
            <p v-if="errors.guild_name || errors.guild_emblem || message" class="mt-2 text-sm text-maroon" role="alert">
                {{ errors.guild_name?.[0] ?? errors.guild_emblem?.[0] ?? message }}
            </p>

            <div class="mt-4 flex flex-wrap gap-2">
                <GlyphButton type="submit" size="sm" intent="success" icon="quill-ink" :loading="saving" :label="saving ? 'Saving…' : 'Save Guild'" :disabled="saving" />
                <GlyphButton size="sm" intent="secondary" label="Cancel" :disabled="saving" @click="emit('done')" />
            </div>
        </div>
    </form>
</template>
