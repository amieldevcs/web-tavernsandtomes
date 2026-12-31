<script setup lang="ts">
import {reactive, ref} from 'vue'
import {RouterLink, useRouter} from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue';
import TextField from '@/components/auth/TextField.vue';
import GlyphButton from '@/components/common/GlyphButton.vue'
import IconPersonAdd from '~icons/material-symbols/PersonAdd'
import { useAuthStore } from '@/stores/auth';
import { parseApiError, type FieldErrors } from '@/lib/error';

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ name: '', email: '', password: '', password_confirmation: ''})
const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

async function submit() {
    loading.value = true
    message.value = ''
    errors.value = {}

    try {
        await auth.register(form)

        await router.replace('/')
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
    <div class="register-view min-h-screen p-7 flex justify-end items-center w-full" id="register-view">
        <AuthCard title="Start Your Adventure" grow>
            <p v-if="message && !Object.keys(errors).length" class="text-red mb-4 text-sm" role="alert">
                {{ message }}
            </p>

            <form @submit.prevent="submit">
                <TextField id="name" label="Name" autocomplete="name"
                    v-model="form.name" :errors="errors.name?.[0]" required />
                <TextField id="email" label="Email" type="email" autocomplete="email"
                    v-model="form.email" :errors="errors.email?.[0]" required />
                <TextField id="password" label="Password (min. 8 characters)" type="password"
                    autocomplete="new-password" v-model="form.password" :errors="errors.password?.[0]" required />
                <TextField id="password_confirmation" label="Confirm password" type="password"
                    autocomplete="new-password" v-model="form.password_confirmation" required />

                <GlyphButton type="submit" :disabled="loading" class="w-full"
                    :loading="loading" :label="loading ? 'Creating account…' : 'Create account'"
                    intent="success" tone="blue" iconType="material" :icon="IconPersonAdd" />
            </form>

            <template #footer>
                Already Registered?
                <RouterLink :to="{ name: 'login' }" class="underline">Sign in</RouterLink>
            </template>

        </AuthCard>
    </div>
</template>
<style scoped>

</style>