<script setup lang="ts">

import { reactive, ref } from 'vue'
import { routeLocationKey, RouterLink, useRoute, useRouter } from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue';
import TextField from '@/components/auth/TextField.vue';
import { useAuthStore } from '@/stores/auth';
import { parseApiError, type FieldErrors } from '@/lib/error';

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '', remember: false })
const loading = ref(false)
const message = ref('')
const errors = ref<FieldErrors>({})

function safeRedirect(): string {
    const target = route.query.redirect

    return typeof target === 'string' && target.startsWith('/') && !target.startsWith('/') 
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
    } catch( e) {
        const parsed = parseApiError(e)
        message.value = parsed.message
        errors.value = parsed.fields
    } finally {
        loading.value = false
    }
}
</script>

<template>

<div class="login-view" id="login-view">
    <AuthCard title="Enter the Tavern" subtitle="Welcome Back">
        <p v-if="route.query.reset" class="text-jade mb-4 text-sm">
            Password updated. Please sign in.
        </p>
        <p v-if="message && !Object.keys(errors).length" class="text-red mb-4 text-sm">
            {{ message }}
        </p>

        <form @submit.prevent="submit">
            <TextField id="email" label="Email" type="email" autocomplete="email" v-model="form.email" :errors="errors.email?.[0]" required />
            <TextField id="password" label="Password" type="password" autocomplete="current-password" v-model="form.password" :errors="errors.password?.[0]" required />
        </form>
    </AuthCard>
</div>


</template>
<style>

.login-view {
    background-image: url('@/assets/app/login_border.webp');
    background-size: contain;
    max-width: 800px;
    width: 100%;
    height: auto;
}

</style> 