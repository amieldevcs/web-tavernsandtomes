<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue';
import TextField from '@/components/auth/TextField.vue';
import { useAuthStore } from '@/stores/auth'
import { parseApiError, type FieldErrors } from '@/lib/error';

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const token = typeof route.query.token === 'string' ? route.query.token : ''
const form = reactive ({
    email: typeof route.query.email === 'string' ? route.query.emaiil : '',
    password: '',
    password_confirmation: ''
})

const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

async function submit() {
    loading.value = true
    message.value = ''
    errors.value = {}

    try {
        await auth.resetPassword({ token, ...form })
        await router.replace({ name: 'login', query: { reset: '1' } })
    } catch(e) {
        const parsed = parseApiError(e)
        message.value = parsed.message
        errors.value = parsed.fields
    } finally {
        loading.value = false
    }
}

</script>
<template>
    <div class="reset-password-view min-h-screen p-7 flex justify-end items-center w-full" id="reset-password-view">
        <AuthCard title="Reset Password">
            <p v-if="!token" class="text-red mb-4 text-sm" role="alert">
                This reset link is incomplete. Please request a new one.
            </p>
            <p v-else-if="message && !Object.keys(errors).length" class="text-red mb-4 text-sm" role="alert">
                {{ message }}
            </p>

            <form v-if="token" @submit.prevent="submit">
                <TextField id="email" label="Email" type="email" autocomplete="email"
                    v-model="form.email" :error="errors.email?.[0]" required />
                <TextField id="password" label="New password" type="password" autocomplete="new-password"
                    v-model="form.password" :error="errors.password?.[0]" required />
                <TextField id="password_confirmation" label="Confirm new password" type="password"
                    autocomplete="new-password" v-model="form.password_confirmation" required />
                <button type="submit" :disabled="loading"
                    class="bg-blue hover:bg-cyan w-full rounded px-4 py-2 text-white disabled:opacity-60">
                    {{ loading ? 'Saving…' : 'Update password' }}
                </button>
            </form>

            <template #footer>
                <RouterLink :to="{ name: 'forgot-password' }" class="underline">Request a new link</RouterLink>
            </template>
        </AuthCard>
    </div>
</template>