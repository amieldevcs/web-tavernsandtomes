<script setup lang="ts">
import GlyphButton from '@/components/common/GlyphButton.vue'

// The end of every form on the sheet: what went wrong, then Save and Cancel.
defineProps<{ label: string; saving: boolean; message?: string }>()
const emit = defineEmits<{ cancel: [] }>()
</script>

<template>
    <div class="mt-5">
        <p v-if="message" class="mb-3 text-sm text-maroon" role="alert">{{ message }}</p>
        <div class="flex flex-wrap items-center gap-4">
            <GlyphButton type="submit" :loading="saving" :label="saving ? 'Saving…' : label" intent="success" icon="quill-ink" :disabled="saving" />
            <button type="button" class="p-1 text-sm text-almond underline hover:text-leather" @click="emit('cancel')">Cancel</button>
        </div>
    </div>
</template>
