<script setup lang="ts">
import { ref } from 'vue'
import {RouterLink} from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue';
import TextField from '@/components/auth/TextField.vue';
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconMail from '~icons/material-symbols/Mail'
import { useAuthStore } from '@/stores/auth';
import { parseApiError, type FieldErrors } from '@/lib/error';

const auth = useAuthStore()
const email = ref('')
const loading = ref(false)
const status = ref('')
const errors = ref<FieldErrors>({})

async function submit() {
    loading.value = true
    status.value = ''
    errors.value = {}

    try {
        status.value = await auth.forgotPassword(email.value);
    } catch(e) {
        errors.value = parseApiError(e).fields
    } finally {
        loading.value = false
    }
}


</script>
<template>

    <div class="forgot-password-view min-h-screen p-7 flex justify-end items-center w-full" id="forgot-password-view">
        <AuthCard title="Lost Your Key">
            <p v-if="status" class="text-blue mb-4 text-sm">{{ status }}</p>

            <form @submit.prevent="submit">
                <TextField id="email" label="Email" type="email" autocomplete="email"
                    v-model="email" :errors="errors.email?.[0]" required />
                <GlyphButton type="submit" :disabled="loading" class="w-full"
                    :loading="loading" :label="loading ? 'Sending…' : 'Email me a reset link'"
                    intent="success" tone="blue" iconType="material" :icon="IconMail" />
            </form>

            <template #footer>
                <RouterLink :to="{ name: 'login' }" class="underline">Back to sign in</RouterLink>
            </template>
        </AuthCard>
    </div>
    
</template>