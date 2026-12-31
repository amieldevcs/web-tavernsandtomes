<script setup lang="ts">

import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue';
import TextField from '@/components/auth/TextField.vue';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import { useAuthStore } from '@/stores/auth';
import { parseApiError, type FieldErrors } from '@/lib/error';

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '', remember: false })
const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})
const hasErrors = ref(false)

function safeRedirect(): string {
    const target = route.query.redirect

    // Only paths inside this app: '//evil.com' also starts with a slash, but is another site.
    return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
        ? target 
        : "/"
}

async function submit() {
    loading.value = true
    message.value = ''
    errors.value = {}

    try {
        await auth.login(form)
        await router.replace(safeRedirect())
    } catch(e) {
        const parsed = parseApiError(e)
        message.value = parsed.message
        errors.value = parsed.fields
        hasErrors.value = (Object.keys(errors.value).length > 0)
    } finally {
        loading.value = false
    }
}
</script>

<template>

<div class="login-view min-h-screen p-7 flex justify-end items-center w-full" id="login-view">
    <AuthCard title="Begin Your Adventure">
        <p v-if="route.query.reset" class="text-blue mb-4 text-sm">
            Password updated. Please sign in.
        </p>
            
        <form @submit.prevent="submit" class="w-full">
            <TextField id="login-email" label="Email" type="email" autocomplete="email" v-model="form.email" :errors="errors.email?.[0]" required />
            <TextField id="login-password" label="Password" type="password" autocomplete="current-password" v-model="form.password" :errors="errors.password?.[0]" required />

            <div class="mb-6 flex items-center justify-between text-sm">
                <label class="flex items-center gap-2">
                    <input type="checkbox" v-model="form.remember" /> Remember me
                </label>
                <RouterLink :to="{ name: 'forgot-password' }" class="text-stone underline">
                    Forgot password?
                </RouterLink>
            </div>

            <button type="submit" :disabled="loading" :aria-busy="loading"
                class="flex items-center justify-center gap-2 bg-blue hover:bg-cyan w-full rounded px-4 py-2 text-white disabled:opacity-60 cursor-pointer">
                <LoadingSpinner v-if="loading" />
                {{ loading ? 'Signing in…' : 'Sign in' }}
            </button>

            <p v-if="message && hasErrors" class="text-red my-4 text-sm">
                {{ message }}
            </p>

        </form>

        <template #footer>
            New adventurer?
            <RouterLink :to="{ name: 'register' }" class="underline">Create an account</RouterLink>
        </template>

    </AuthCard>
</div>


</template>