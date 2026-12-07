<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AuthCard from '@/components/auth/AuthCard.vue'
import { useAuthStore } from '@/stores/auth'
import { parseApiError } from '@/lib/errors'

const auth = useAuthStore()
const router = useRouter()
const sent = ref(false)
const error = ref('')

async function resend() {
  error.value = ''
  try {
    await auth.resendVerification()
    sent.value = true
  } catch (e) {
    error.value = parseApiError(e).message
  }
}

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}

// The email link opens in a new tab. When the user comes back to THIS tab,
// re-check their status so the page moves on by itself.
function refresh() {
  void auth.fetchUser()
}
onMounted(() => window.addEventListener('focus', refresh))
onUnmounted(() => window.removeEventListener('focus', refresh))

watch(() => auth.isVerified, (verified) => {
  if (verified) router.replace('/')
})
</script>
<template>
    <div class="forgot-password-view min-h-screen p-7 flex justify-end items-center w-full" id="forgot-password-view">
        <AuthCard title="Lost Your Key">
             <p class="text-almond mb-4">
                We sent a verification link to <strong>{{ auth.user?.email }}</strong>.
                Click it to unlock the tavern.
            </p>
            <p v-if="sent" class="text-jade mb-4 text-sm">A new link is on its way.</p>
            <p v-if="error" class="text-red mb-4 text-sm" role="alert">{{ error }}</p>

            <button type="button" @click="resend"
                class="bg-jade hover:bg-moss w-full rounded px-4 py-2 text-white">
                    Resend verification email
            </button>

            <template #footer>
                <button type="button" class="underline" @click="logout">Log out</button>
            </template>
        </AuthCard>
    </div>
    
</template>